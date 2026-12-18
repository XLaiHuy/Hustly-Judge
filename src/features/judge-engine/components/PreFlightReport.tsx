import { useState, useId } from "react";
import type { stressTestDraft } from "../judgeOrchestrator";
import { stripQuestionNumber } from "../contracts";
import { useCopy } from "../i18n";
import {
  Analysis,
  ProbeCard,
  errorText,
  ExpertVerdict,
  CriterionHeading,
} from "./common";
import { AiModeBadge } from "./AiModeBadge";
export type Report = Awaited<ReturnType<typeof stressTestDraft>>;
type Reply = (k: number, q: string, text: string) => Promise<Report>;
function DefenseQuestion({
  k,
  q,
  answer,
}: {
  k: number;
  q: string;
  answer: Reply;
}) {
  const t = useCopy(),
    id = useId();
  const [open, setOpen] = useState(false),
    [replyText, setText] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [answered, setAnswered] = useState<{
    userReply: string;
    aiVerdict: "resolved" | "partial";
    aiFeedback: string;
    ai: Pick<Report, "mode" | "reason" | "provider">;
  }>();
  async function send() {
    const userReply = replyText.trim();
    if (!userReply || busy) return;
    setBusy(true);
    setError("");
    try {
      const {
        answer: aiFeedback,
        mode,
        provider,
        reason,
        defenseResolved,
      } = await answer(k, q, userReply);
      setAnswered({
        userReply,
        aiVerdict: defenseResolved ? "resolved" : "partial",
        aiFeedback,
        ai: { mode, provider, reason },
      });
      setOpen(false);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  const resolved = answered?.aiVerdict === "resolved";
  return (
    <section className="defense jstack">
      <div className="between">
        <strong id={id}>
          {k}. {q}
        </strong>
        {answered && (
          <span className="positive score-pill">
            ✓ {t("Đã trả lời", "Answered")}
          </span>
        )}
      </div>
      <div aria-live="polite">
        {answered && (
          <div className="jstack">
            <p className="team-answer">{answered.userReply}</p>
            <div className={"finding " + (resolved ? "positive" : "caution")}>
              <strong>
                {resolved
                  ? t("✓ Đã bịt lỗ hổng", "✓ Gap closed")
                  : t("! Còn hở — cần bổ sung", "! More evidence needed")}
              </strong>
              <p>{answered.aiFeedback}</p>
              <AiModeBadge {...answered.ai} />
            </div>
          </div>
        )}
      </div>
      {!open && (
        <button
          type="button"
          aria-controls={id + "-reply"}
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          {answered
            ? t("Trả lời bổ sung", "Add to answer")
            : t("Trả lời câu này", "Answer this")}
        </button>
      )}
      <div id={id + "-reply"} hidden={!open}>
        {open && (
          <div className="jstack">
            <textarea
              aria-labelledby={id}
              autoFocus
              rows={3}
              maxLength={2000}
              placeholder={t(
                "Nhập câu trả lời, số liệu hoặc cách xử lý của đội...",
                "Enter your answer, data or approach...",
              )}
              value={replyText}
              onChange={(e) => setText(e.target.value)}
              disabled={busy}
            />
            <div className="jrow">
              <button
                type="button"
                className="primary"
                disabled={busy || !replyText.trim()}
                onClick={send}
              >
                {busy
                  ? t("Đang xem xét…", "Reviewing…")
                  : t("Gửi phản biện", "Send defense")}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setOpen(false)}
              >
                {t("Đóng", "Close")}
              </button>
            </div>
            {error && <p role="alert">{t(error)}</p>}
          </div>
        )}
      </div>
    </section>
  );
}
export function PreFlightReport({
  result: r,
  answer,
}: {
  result: Report;
  answer: Reply;
}) {
  const t = useCopy(),
    s = r.similarity;
  return (
    <div className="jstack">
      <h2>{t("Báo cáo chuyên gia", "Expert review")}</h2>
      <ExpertVerdict
        details={r.criteriaBreakdown}
        ai={r}
        summary={r.executiveSummary}
      />
      <ProbeCard probe={r.probe} />
      {r.vision.map((x, i) => (
        <p key={i}>
          {t("Ảnh", "Image")} {i + 1} · {x.summary || t(x.reason ?? "—")}
        </p>
      ))}
      <div className="jcard">
        {t("Ý tưởng tương tự", "Similar ideas")} ·{" "}
        {s.locked
          ? t(
              "Cần ít nhất 5 đội độc lập",
              "At least 5 independent teams required",
            )
          : s.percent + "% · " + t(s.signal ?? "")}
      </div>
      {r.criteriaBreakdown.map((d) => (
        <details key={d.name} className="jcard">
          <summary>
            <CriterionHeading {...d} />
          </summary>
          <Analysis item={d} />
        </details>
      ))}
      <h3>{t("5 câu hỏi phản biện", "5 defense questions")}</h3>
      {r.questions.map((q, i) => (
        <DefenseQuestion
          key={i}
          k={i + 1}
          q={t(stripQuestionNumber(q))}
          answer={answer}
        />
      ))}
    </div>
  );
}
