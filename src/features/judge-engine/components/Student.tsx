"use client";
import { useEffect, useRef, useState } from "react";
import {
  ClipboardCheck,
  MousePointerClick,
  ShieldAlert,
  MessagesSquare,
} from "lucide-react";
import { useCopy } from "../i18n";
import { api, errorText, Modal, type Round } from "./common";
import {
  PreFlightComposer,
  blank,
  docs,
  LinkFields,
  type Draft,
} from "./PreFlightComposer";
import { SummarySections, type Profile } from "./SummarySections";
import {
  PreFlightReport,
  type Report,
  type DefenseAnswer,
} from "./PreFlightReport";
type SavedRun = {
  id: string;
  createdAt: string;
  teamDraftText: string;
  demoUrl: string;
  repoUrl: string;
  slideOrDriveUrl: string;
  report: Report;
  draft?: Draft;
  chat: string[];
  defenseReplies: Record<string, DefenseAnswer>;
};
function runScore(report: Report) {
  const rows = report.criteriaBreakdown ?? [];
  if (!rows.length) return null;
  const totalW = rows.reduce((s, x) => s + (x.weight || 0), 0);
  if (totalW <= 0) return null;
  const avg = rows.reduce((s, x) => s + x.score * x.weight, 0) / totalW;
  return avg.toFixed(1);
}
function formatRunTime(iso: string, locale: string) {
  try {
    return new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}
type Revision = {
  id: string;
  versionNumber: number;
  notes: string;
  file: string;
  link: string;
  revisionStatus: string;
  score: number | null;
  feedback: string | null;
  advancing: boolean;
  judgeSubmission?: {
    id: string;
    teamConsentStatus: string;
    review: { showcaseSummaryJson: Profile };
  };
};
const roundCache = new Map<string, Round>();
let lastLoadedRound: Round | undefined;
type Props = {
  authenticated: boolean;
  competitionId: string;
  real: { id: string; name: string; rules: string };
  siblingRoundIds?: string[];
  status?: string;
  history: Revision[];
  active: boolean;
};
export function PreFlight({
  authenticated,
  competitionId,
  real,
  siblingRoundIds,
  status,
  history,
  active,
}: Props) {
  const t = useCopy(),
    [round, set] = useState<Round | undefined>(() => roundCache.get(real.id)),
    [loaded, setLoaded] = useState<boolean>(() => roundCache.has(real.id)),
    [newDraft, setNewDraft] = useState(blank),
    [followUp, setFollowUp] = useState(blank),
    [official, edit] = useState(blank),
    [open, show] = useState(false),
    [opt, consent] = useState(false);
  const [runs, setRuns] = useState<SavedRun[]>([]),
    [selection, select] = useState<
      | { mode: "new"; activeRunId?: never }
      | { mode: "view"; activeRunId: string }
    >({ mode: "new" }),
    [busy, wait] = useState(false),
    [error, err] = useState(""),
    [step, progress] = useState(-1);
  const interacted = useRef(false);
  const signedIn = useRef(authenticated);
  const { mode, activeRunId } = selection;
  const selected = runs.find((run) => run.id === activeRunId);
  const result = selected?.report,
    chat = selected?.chat ?? [];
  const draft = mode === "new" ? newDraft : followUp;
  const saved =
    selected?.draft ??
    (selected
      ? {
          ...blank,
          draftText: selected.teamDraftText,
          demoUrl: selected.demoUrl,
          repoUrl: selected.repoUrl,
          slideOrDriveUrl: selected.slideOrDriveUrl,
        }
      : blank);
  function write(value: Draft) {
    interacted.current = true;
    if (mode === "new") setNewDraft(value);
    else setFollowUp(value);
  }
  const displayRound = round ?? (!loaded ? lastLoadedRound : undefined);
  const can =
      status === "Approved" &&
      active &&
      history[0]?.revisionStatus !== "locked",
    github = displayRound?.allowedInputs.includes("github_repo") ?? false;
  function selectRun(run: SavedRun) {
    interacted.current = true;
    setFollowUp(blank);
    select({ mode: "view", activeRunId: run.id });
    err("");
  }
  function startNewReview() {
    interacted.current = true;
    select({ mode: "new" });
    setFollowUp(blank);
    err("");
  }
  useEffect(() => {
    // Pool keys PreFlight by round. A late load may fill the list, never replace an edit.
    const controller = new AbortController();
    const { signal } = controller;
    const siblingKey = (siblingRoundIds ?? []).join(",");
    async function load() {
      const { round: fetchedRound } = await api<{ round: Round }>(
        "judge/rounds?competitionRoundId=" + encodeURIComponent(real.id),
        undefined,
        "GET",
        signal,
      );
      if (signal.aborted) return;
      roundCache.set(real.id, fetchedRound);
      lastLoadedRound = fetchedRound;
      set(fetchedRound);
      setLoaded(true);
      if (siblingKey) {
        const others = siblingKey
          .split(",")
          .filter((id) => id && id !== real.id && !roundCache.has(id));
        if (others.length) {
          Promise.allSettled(
            others.map((id) =>
              api<{ round: Round }>(
                "judge/rounds?competitionRoundId=" + encodeURIComponent(id),
                undefined,
                "GET",
                signal,
              ).then((res) => {
                if (!signal.aborted && res?.round) {
                  roundCache.set(id, res.round);
                }
              }),
            ),
          ).catch(() => {});
        }
      }
      if (!signedIn.current) return;
      const { runs: history } = await api<{ runs: SavedRun[] }>(
        "judge/stress-test?roundId=" + encodeURIComponent(fetchedRound.id),
        undefined,
        "GET",
        signal,
      );
      if (signal.aborted) return;
      setRuns((current) => [
        ...current,
        ...history.filter((row) => !current.some((c) => c.id === row.id)),
      ]);
      if (!interacted.current && history.length)
        select({ mode: "view", activeRunId: history[0].id });
    }
    load().catch((e) => {
      if (!signal.aborted) {
        setLoaded(true);
        err(errorText(e));
      }
    });
    return () => controller.abort();
  }, [real.id]);
  useEffect(() => {
    if (
      location.hash === "#consent" &&
      history.some(
        (s) => s.judgeSubmission?.teamConsentStatus === "pending_team",
      )
    )
      show(true);
  }, [history]);
  async function work(task: () => Promise<void>) {
    wait(true);
    err("");
    try {
      await task();
    } catch (e) {
      err(errorText(e));
    } finally {
      wait(false);
      progress(-1);
    }
  }
  function reviewForm(
    roundId: string,
    base: Draft,
    question: string,
    history: string[] = [],
    extra: Record<string, string | number | undefined> = {},
  ) {
    const f = new FormData();
    for (const [k, v] of Object.entries({
      ...base,
      question,
      roundId,
      lang: t("vi", "en"),
      history: JSON.stringify(history.slice(-6).map((x) => x.slice(0, 2000))),
      ...extra,
    }))
      if (typeof v === "string" || typeof v === "number" || v instanceof File)
        f.set(k, v instanceof File ? v : String(v));
    base.images.forEach((x) => f.append("images", x));
    return f;
  }
  function review(question = "") {
    if (!round || busy || (mode === "view" && !followUp.draftText.trim()))
      return;
    interacted.current = true;
    const isFollowUp = mode === "view" && !!activeRunId;
    const base = isFollowUp ? { ...draft, draftText: saved.draftText } : draft;
    const q = (isFollowUp ? draft.draftText : question).trim().slice(0, 2000);
    work(async () => {
      progress(0);
      const f = reviewForm(
        round.id,
        base,
        q,
        chat,
        isFollowUp ? { runId: activeRunId } : {},
      );
      const res = await fetch("/api/judge/stress-test", {
        method: "POST",
        headers: { Accept: "text/event-stream" },
        body: f,
      });
      if (!res.ok) throw Error((await res.json()).error);
      const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "",
        done = false;
      while (!done) {
        const part = await reader.read();
        if (part.done) break;
        buffer += part.value;
        const events = buffer.split("\n\n");
        buffer = events.pop()!;
        for (const event of events) {
          const [name, line] = event.split("\ndata: ");
          const data = JSON.parse(line);
          if (name === "event: progress") progress(data);
          if (name === "event: error") throw Error(data.reason);
          if (name === "event: result") {
            done = true;
            if (isFollowUp) {
              setRuns((prev) =>
                prev.map((run) =>
                  run.id === activeRunId
                    ? { ...run, chat: [...run.chat, q, data.answer].slice(-24) }
                    : run,
                ),
              );
              setFollowUp(blank);
            } else {
              if (!data.runId)
                throw Error(
                  t(
                    "Không lưu được lượt rà bài.",
                    "Could not save the review.",
                  ),
                );
              const run: SavedRun = {
                id: data.runId,
                createdAt: new Date().toISOString(),
                teamDraftText: base.draftText,
                demoUrl: base.demoUrl,
                repoUrl: base.repoUrl,
                slideOrDriveUrl: base.slideOrDriveUrl,
                report: data,
                draft: base,
                chat: q ? [q, data.answer] : [],
                defenseReplies: {},
              };
              setRuns((prev) => [run, ...prev.filter((x) => x.id !== run.id)]);
              setNewDraft(blank);
              selectRun(run);
            }
          }
        }
      }
      if (!done) throw Error(t("Mất kết nối", "Connection lost"));
    });
  }
  function transfer(value: Draft) {
    edit(value);
    consent(false);
    show(true);
  }
  const options = [
    t("Rà theo thang điểm", "Review the full rubric"),
    t("Kiểm tra bản chạy thử", "Test the live demo"),
    t("Tìm điểm còn thiếu", "Identify critical gaps"),
    t("Luyện 5 câu phản biện", "Practice 5 defense questions"),
  ];
  const stages = [
    t("Đọc tài liệu và ảnh", "Read files and images"),
    t("Đối chiếu thể lệ", "Check rules"),
    t("Kiểm tra demo", "Test demo"),
    t("So sánh ý tưởng", "Compare ideas"),
    t("Tổng hợp và đặt 5 câu hỏi", "Review and ask 5 questions"),
  ];
  return (
    <>
      <div className="jrow official">
        <strong>
          {t(real.name)} · {t("Rà soát trước khi nộp", "Pre-submission review")}
        </strong>
        {history.length > 0 && (
          <button onClick={() => transfer(blank)}>
            {t("Lịch sử phiên bản", "Version history")} · v
            {history[0].versionNumber} · {t(history[0].revisionStatus)}
          </button>
        )}
        <button
          className="primary"
          disabled={!can || busy}
          onClick={() => transfer(result ? saved : draft)}
        >
          {t("Nộp bài chính thức", "Official submission")}
        </button>
      </div>
      {status === "Pending" && (
        <p>
          {t(
            "Đơn đăng ký đang chờ duyệt. Đội vẫn có thể rà soát bản nháp tại đây.",
            "Your application is pending. You can still review your draft here.",
          )}
        </p>
      )}
      {history[0]?.judgeSubmission?.teamConsentStatus === "pending_team" && (
        <button onClick={() => transfer(blank)}>
          {t("Xem lời mời lên thư viện", "Review nomination")}
        </button>
      )}
      {displayRound ? (
        <div className={"preflight jstack " + (!result ? "welcome" : "")}>
          {runs.length > 0 && (
            <div
              className="run-history"
              aria-label={t("Lịch sử rà bài", "Review history")}
            >
              <span className="run-history-label">
                {t("Lượt rà trước", "Previous reviews")}
              </span>
              {runs.map((run) => {
                const score = runScore(run.report);
                const answered = Object.keys(run.defenseReplies ?? {}).length;
                return (
                  <button
                    key={run.id}
                    disabled={busy}
                    aria-pressed={activeRunId === run.id}
                    type="button"
                    className={activeRunId === run.id ? "selected" : ""}
                    onClick={() => selectRun(run)}
                  >
                    {formatRunTime(run.createdAt, t("vi-VN", "en-GB"))}
                    {score ? ` · ${score}/5` : ""}
                    {answered > 0
                      ? ` · ${answered}/5 ${t("phản biện", "answered")}`
                      : ""}
                  </button>
                );
              })}
              <button type="button" disabled={busy} onClick={startNewReview}>
                + {t("Rà bài mới", "New review")}
              </button>
            </div>
          )}
          {!result && (
            <div className="flight-intro">
              <h2>
                {t(
                  "Bạn muốn kiểm chứng điều gì trước khi nộp?",
                  "What would you like to verify before submitting?",
                )}
              </h2>
              <p>
                {[
                  displayRound.categoryType,
                  ...displayRound.quickPicksJson.map((n) => n.label),
                ]
                  .map((x) => t(x))
                  .join(" · ")}
              </p>
            </div>
          )}
          {result && (
            <>
              <PreFlightReport
                key={activeRunId ?? "current"}
                result={result}
                initialReplies={selected?.defenseReplies}
                onAnswered={(k, entry) => {
                  setRuns((prev) =>
                    prev.map((run) =>
                      run.id === activeRunId
                        ? {
                            ...run,
                            defenseReplies: {
                              ...run.defenseReplies,
                              [k]: entry,
                            },
                          }
                        : run,
                    ),
                  );
                }}
                answer={(k, q, text) =>
                  api<Report>(
                    "judge/stress-test",
                    reviewForm(
                      round?.id ?? displayRound.id,
                      saved,
                      `[Câu hỏi phản biện #${k}]: ${q}\n[Phản biện của đội]: ${text}`,
                      chat,
                      {
                        runId: activeRunId,
                        defenseIndex: k,
                        defenseReplyText: text,
                      },
                    ),
                  )
                }
              />
              <div className="jrow">
                <button
                  className="primary"
                  disabled={!can}
                  onClick={() => transfer(saved)}
                >
                  {t(
                    "Dùng bản nháp này để nộp bài",
                    "Use this draft for submission",
                  )}
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    startNewReview();
                    setNewDraft(saved);
                  }}
                >
                  {t("Sửa bản nháp", "Edit draft")}
                </button>
              </div>
              {chat.map((m, i) => (
                <div className="jcard" key={i}>
                  {m}
                </div>
              ))}
            </>
          )}
          {step >= 0 && (
            <ol aria-live="polite">
              {stages.map((x, i) => (
                <li key={x} className={step === i ? "accent" : ""}>
                  {i < step ? "✓" : i === step ? "◉" : "○"} {x}
                </li>
              ))}
            </ol>
          )}
          <PreFlightComposer
            value={draft}
            update={write}
            run={() => review()}
            github={github}
            busy={busy || !round}
            key={activeRunId ?? "new"}
            chat={mode === "view"}
          />
          {!result && (
            <div className="suggestions">
              {[
                ClipboardCheck,
                MousePointerClick,
                ShieldAlert,
                MessagesSquare,
              ].map((Icon, i) => (
                <button
                  key={i}
                  disabled={busy || !round}
                  onClick={() => {
                    if (
                      draft.draftText ||
                      draft.demoUrl ||
                      draft.repoUrl ||
                      draft.slideOrDriveUrl ||
                      draft.file ||
                      draft.images.length
                    )
                      review(options[i]);
                    else write({ ...draft, draftText: options[i] + "\n" });
                  }}
                >
                  <Icon size={18} />
                  {options[i]}
                </button>
              ))}
            </div>
          )}
          <details className="review-rules">
            <summary>{t("Yêu cầu của vòng thi", "Round requirements")}</summary>
            <p>
              {real.rules
                .split(/\n/)
                .map((rule) => t(rule))
                .join("\n")}
            </p>
          </details>
        </div>
      ) : loaded ? (
        <p>
          {t(
            "Chưa có thang điểm cho vòng này.",
            "No rubric yet for this round.",
          )}
        </p>
      ) : (
        <div
          className="preflight jstack welcome"
          aria-busy="true"
          style={{ minHeight: 420 }}
        />
      )}
      {!open && error && <p role="alert">{t(error)}</p>}
      {open && (
        <Modal
          title={
            t("Nộp bài chính thức", "Official submission") +
            " · " +
            t(real.name)
          }
          close={() => show(false)}
        >
          {history.map((s) => (
            <div key={s.id} className="jcard">
              {[
                "v" + s.versionNumber,
                s.revisionStatus !== "superseded" && t("latest"),
                s.revisionStatus !== "latest" && t(s.revisionStatus),
                t("Score") + " " + (s.score ?? "—") + "/100",
                s.feedback,
                s.advancing && t("Advancing"),
              ]
                .filter(Boolean)
                .join(" · ")}
              <p>{s.notes}</p>
              {s.link && (
                <a href={s.link} rel="noreferrer" target="_blank">
                  {t("Liên kết bài nộp", "Submission link")} ↗{" "}
                </a>
              )}
              {s.file && (
                <a download href={s.file}>
                  {t("Tải tệp", "Download")}
                </a>
              )}
              {s.revisionStatus !== "superseded" &&
                s.judgeSubmission?.teamConsentStatus === "approved" && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      work(async () => {
                        await api(
                          "judge/consent",
                          {
                            action: "revoke",
                            submissionId: s.judgeSubmission?.id,
                          },
                          "PATCH",
                        );
                        location.reload();
                      })
                    }
                  >
                    {t("Thu hồi công khai", "Revoke publication")}
                  </button>
                )}
              {s.revisionStatus !== "superseded" &&
                s.judgeSubmission?.teamConsentStatus === "pending_team" && (
                  <div id="consent">
                    <p>
                      {t(
                        "Khi đồng ý, đội cho phép công bố bản tóm tắt và các liên kết đã nộp.",
                        "Approval allows publication of the summary and submitted links.",
                      )}
                    </p>
                    <SummarySections
                      summary={s.judgeSubmission.review.showcaseSummaryJson}
                    />
                    {["approve", "decline"].map((action) => (
                      <button
                        key={action}
                        disabled={busy}
                        onClick={() =>
                          work(async () => {
                            await api(
                              "judge/consent",
                              { action, submissionId: s.judgeSubmission?.id },
                              "PATCH",
                            );
                            location.reload();
                          })
                        }
                      >
                        {action === "approve"
                          ? t("Đồng ý công khai", "Approve publication")
                          : t("Từ chối", "Decline")}
                      </button>
                    ))}
                  </div>
                )}
            </div>
          ))}
          {can && (
            <form
              className="jstack"
              onSubmit={(e) => {
                e.preventDefault();
                work(async () => {
                  const file = official.file
                    ? await new Promise<string>((resolve, reject) => {
                        const reader = new FileReader();
                        reader.onload = () => resolve(String(reader.result));
                        reader.onerror = reject;
                        reader.readAsDataURL(official.file!);
                      })
                    : "";
                  const receipt = await api<{ syncPending?: boolean }>(
                    "competitions/" + competitionId + "/teams",
                    {
                      action: "submit",
                      roundId: real.id,
                      notes: official.draftText,
                      file,
                      demoUrl: official.demoUrl,
                      repoUrl: official.repoUrl,
                      slideOrDriveUrl: official.slideOrDriveUrl,
                      teamOptInShowcase: opt,
                    },
                  );
                  if (receipt.syncPending)
                    window.alert(
                      t(
                        "Đã nhận bài. BTC cần đồng bộ lại trên Bàn chấm.",
                        "Submission received. The organizer needs to retry synchronization.",
                      ),
                    );
                  location.reload();
                });
              }}
            >
              <label>
                {t("Tóm tắt", "Summary")}
                <textarea
                  rows={5}
                  value={official.draftText}
                  onChange={(e) =>
                    edit({ ...official, draftText: e.target.value })
                  }
                />
              </label>
              <LinkFields value={official} update={edit} github={github} />
              <label>
                PDF · DOCX · TXT {official.file?.name}
                <input
                  type="file"
                  accept={docs}
                  onChange={(e) =>
                    edit({ ...official, file: e.target.files?.[0] })
                  }
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={opt}
                  onChange={(e) => consent(e.target.checked)}
                />{" "}
                {t(
                  "Đồng ý cho phép BTC đưa tóm tắt 4 mục và các liên kết đã nộp lên Thư viện bài làm nếu được chọn",
                  "Allow organizers to publish the four-part summary and submitted links if selected",
                )}
              </label>
              <button disabled={busy} className="primary">
                {t("Xác nhận nộp", "Confirm submission")}
              </button>
            </form>
          )}
          {error && <p role="alert">{t(error)}</p>}
        </Modal>
      )}
    </>
  );
}
