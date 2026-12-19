"use client";
import { useEffect, useRef, useId, type ReactNode } from "react";
import {
  advancingBadges,
  type Rubric,
  type PickList,
  type Assessment,
} from "../contracts";
import {
  localizeFinding,
  overview,
  practicalFix,
  repeatsRule,
} from "../feedback";
import { FallbackNote } from "./FallbackNote";
import { useCopy } from "../i18n";
import type { aiJudgeEvaluate } from "../judgeOrchestrator";
export type Detail = Awaited<
  ReturnType<typeof aiJudgeEvaluate>
>["details"][number];
import type { Probe } from "../webProbe";

export type Round = {
  id: string;
  name: string;
  competitionId: string;
  topN: number;
  categoryType: string;
  rubricJson: Rubric;
  quickPicksJson: PickList;
  quickPickToken?: string;
  competitionRoundId: string;
  briefText: string | null;
  briefTitle: string | null;
  showcasePublished: boolean;
  allowedInputs: string[];
};
export type Entry = {
  id: string;
  versionNumber: number;
  revisionStatus: string;
  reopenedForResubmit: boolean;
  sourceSubmission?: { link: string } | null;
  sourceSubmissionId: string | null;
  slideOrDriveUrl: string | null;
  teamConsentStatus: string;
  structuredDossierJson: Record<string, string> | null;
  teamName: string;
  title: string;
  rawText: string;
  demoUrl: string | null;
  repoUrl: string | null;
  webProbeJson: Probe | null;
  repoInspectJson: {
    status: string;
    readmeExcerpt?: string;
    topFiles?: string[];
  } | null;
  similarRefsJson: { teamName: string; content: string }[];
  triageReasons: string[];
  chunks: { pageNumber: number; chunkKey: string; content: string }[];
  review: {
    aiMode: string;
    aiProvider: string;
    aiModeReason: string | null;
    aiCriteriaDetailsJson: Detail[] | null;
    showcaseBadge: string;
    gradedByName: string | null;
    aiScoresJson: Assessment[];
    humanScoresJson: Record<string, number> | null;
    totalScore: number;
    humanFeedback: string | null;
    aiFeedback: string;
    decision: string;
    optInShowcase: boolean;
  };
};
export async function api<T>(
  path: string,
  data?: unknown,
  method = data ? "POST" : "GET",
  signal?: AbortSignal,
): Promise<T> {
  const form = data instanceof FormData;
  const r = await fetch("/api/" + path, {
    method,
    signal,
    cache: "no-store",
    headers: data && !form ? { "Content-Type": "application/json" } : {},
    body: form ? data : JSON.stringify(data),
  });
  const result = await r.json();
  if (!r.ok) throw Error(result.error || "Không thể thực hiện. Thử lại sau.");
  return result;
}
export function Modal({
  title,
  close,
  children,
  drawer = "",
  tools,
  subtitle,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  drawer?: string;
  tools?: ReactNode;
  subtitle?: string;
}) {
  const t = useCopy();
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={(drawer ? "drawer-backdrop" : "modal-backdrop") + " open"}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      onClose={(e) => {
        if (!e.currentTarget.open) close();
      }}
    >
      {drawer ? (
        <aside className={drawer} id="drawerEl">
          <div className="drawer-head">
            <div>
              <strong id={id} style={{ fontSize: 14 }}>
                {title}
              </strong>
              <div className="xs muted" id="drawerRole">
                {subtitle}
              </div>
            </div>
            <div className="row">
              {tools}
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => ref.current?.close()}
              >
                {t("Đóng", "Close")}
              </button>
            </div>
          </div>
          {children}
        </aside>
      ) : (
        <div className="modal stack">
          <div className="between">
            <h2 id={id} style={{ margin: 0, fontSize: 17 }}>
              {title}
            </h2>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => ref.current?.close()}
            >
              {t("Đóng", "Close")}
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
export function errorText(e: unknown) {
  return e instanceof Error ? e.message : "Không thể kết nối";
}

const tone = (score: number) =>
  score <= 2 ? "risk" : score < 4 ? "caution" : "positive";
export function CriterionHeading({
  name,
  weight,
  score,
  verdict,
}: {
  name: string;
  weight: number;
  score: number;
  verdict?: string;
}) {
  const t = useCopy();
  return (
    <span className={"criterion-heading " + tone(score)}>
      <span className="criterion-line">
        <b>{t(name)}</b> <small>{weight}%</small>
        <span className="score-pill">{score}/5</span>
      </span>
      <span className="criterion-line">
        <span className="score-track" aria-hidden="true">
          <span style={{ width: score * 20 + "%" }} />
        </span>
        {verdict && <small>{t(verdict)}</small>}
      </span>
    </span>
  );
}

export function ExpertVerdict({
  details,
  ai,
  compact = false,
}: {
  details: Detail[];
  ai?: { mode: string; reason?: string | null };
  compact?: boolean;
}) {
  const t = useCopy();
  const en = t("vi", "en") === "en";
  const report = overview(
    details.map((item) => localizeFinding(item, en, t)),
    en,
  );
  const total = details.reduce((n, d) => n + (d.weight || 1), 0);
  const avg =
    details.reduce((n, d) => n + d.score * (d.weight || 1), 0) / total;
  const level = details.some((d) => d.score <= 2)
    ? "risk"
    : avg >= 4 && !details.some((d) => d.fatalFlaws.length)
      ? "positive"
      : "caution";
  return (
    <section
      className={"expert-verdict jcard jstack " + (compact ? "compact" : "")}
    >
      <h3>{t("Nhận xét tổng quan", "Review summary")}</h3>
      <div className="jrow">
        <span className={"score-pill " + level}>
          {level === "risk"
            ? t("Thiếu dẫn chứng cốt lõi", "Key evidence missing")
            : level === "positive"
              ? t("Sẵn sàng nộp", "Ready to submit")
              : t("Cần chỉnh trước khi nộp", "Revise before submission")}
        </span>
        <b>
          {t("Ước tính", "Estimate")} {avg.toFixed(1)}/5
        </b>
        {ai?.mode === "live" ? (
          <small className="review-source">
            {t(
              "Có nhận xét riêng cho bài này",
              "Includes feedback tailored to this entry",
            )}
          </small>
        ) : (
          <FallbackNote result={ai} />
        )}
      </div>
      <p>{report.conclusion}</p>
      <div className="verdict-grid">
        {[report.highlights, report.risks].map((lines, i) => (
          <div key={i} className={"finding " + (i ? "risk" : "positive")}>
            <strong>
              {i
                ? t("Điểm cần kiểm tra trước", "Priority risks")
                : t("Điểm sáng nổi bật", "Key strengths")}
            </strong>
            <ul>
              {lines.map((line, k) => (
                <li key={k}>{line}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Analysis({ item }: { item: Detail }) {
  const t = useCopy();
  const d = localizeFinding(item, t("vi", "en") === "en", t);
  const fix = repeatsRule(d.suggestedFix, item.ruleCitation)
    ? practicalFix(d.name, t("vi", "en") === "en")
    : d.suggestedFix;
  return (
    <div className="analysis">
      <div className="finding positive">
        <strong>✓ {t("Điểm mạnh", "Strengths")}</strong>
        <p className={d.strengths.length ? "" : "muted"}>
          {d.strengths.join(" ") ||
            t(
              "Chưa thấy dẫn chứng cụ thể cho tiêu chí này trong bản nháp",
              "No specific evidence for this criterion in the draft yet.",
            )}
        </p>
      </div>
      <div className={"finding " + (d.fatalFlaws.length ? "risk" : "neutral")}>
        <strong>! {t("Điểm còn thiếu", "Critical gaps")}</strong>
        <p>
          {d.fatalFlaws.join(" ") ||
            t(
              "Chưa phát hiện thiếu sót cụ thể. Cần kiểm chứng kết quả độc lập.",
              "No specific gap identified. Verify the result independently.",
            )}
        </p>
      </div>
      <div className="finding action">
        <strong>→ {t("Cách cải thiện", "Practical fix")}</strong>
        <p>{fix}</p>
      </div>
      <small>
        {t("Đối chiếu thể lệ", "Rule reference")}:{" "}
        {item.ruleCitation
          .replace("Rules · Section", "Thể lệ · Mục")
          .replace("Rubric · ", "Thang điểm · ")
          .split(" — ")
          .map((x) => t(x))
          .join(" — ")
          .replace("Thể lệ · Mục", t("Thể lệ · Mục", "Rules · Section"))
          .replace("Thang điểm", t("Thang điểm", "Rubric"))}
      </small>
    </div>
  );
}
export function ProbeCard({ probe: p }: { probe?: Probe | null }) {
  const t = useCopy();
  if (!p) return null;
  return (
    <div className="jcard">
      <b>
        {!p.httpStatus || p.httpStatus >= 400
          ? t("Không truy cập được", "Demo unavailable") +
            (p.httpStatus ? " · " + p.httpStatus : "")
          : p.isStaticShell
            ? t("Chỉ là ảnh tĩnh", "Static preview")
            : t(
                "Có thể tương tác với bản chạy thử",
                "Working demo · Interactive",
              ) +
              " (" +
              p.interactiveCount +
              " " +
              t("thao tác", "controls") +
              ")"}
      </b>
      <p>{p.visionSummary}</p>
      {p.screenshotDataUrl && (
        <details>
          <summary>{t("Xem ảnh chụp", "View screenshot")}</summary>
          <img
            src={p.screenshotDataUrl}
            alt={t("Ảnh chụp demo", "Demo screenshot")}
          />
        </details>
      )}
    </div>
  );
}
export function BadgeSelect({
  value,
  onChange,
  n,
  advancing = true,
}: {
  value: string;
  onChange: (x: string) => void;
  n: number;
  advancing?: boolean;
}) {
  const t = useCopy();
  const hintId = useId();
  return (
    <>
      <select
        aria-label={t("Nhãn thư viện", "Library badge")}
        aria-describedby={advancing ? undefined : hintId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {["none", "top_n", "highlight", "reference", "winner", "runner_up"].map(
          (k) => (
            <option
              value={k}
              key={k}
              disabled={!advancing && advancingBadges.has(k)}
            >
              {k === "none"
                ? t("Không đưa lên", "Do not publish")
                : k === "top_n"
                  ? "Top " + n
                  : t(k)}
            </option>
          ),
        )}
      </select>
      {!advancing && (
        <small id={hintId}>
          {t(
            "Trước khi vào Top N, đội chỉ có thể nhận nhãn Ý tưởng nổi bật hoặc Bài tham khảo.",
            "Only Highlight and Reference are available until the team is selected for Top N.",
          )}
        </small>
      )}
    </>
  );
}
