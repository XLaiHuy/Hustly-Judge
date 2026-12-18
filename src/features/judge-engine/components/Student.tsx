"use client";
import { useEffect, useState } from "react";
import {
  ScanLine,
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
import { PreFlightReport, type Report } from "./PreFlightReport";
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
    review: { showcaseSummaryJson: Record<string, string> };
  };
};
type Props = {
  competitionId: string;
  real: { id: string; name: string; rules: string };
  status?: string;
  history: Revision[];
  active: boolean;
};
export function PreFlight({
  competitionId,
  real,
  status,
  history,
  active,
}: Props) {
  const t = useCopy(),
    [round, set] = useState<Round>(),
    [draft, write] = useState(blank),
    [official, edit] = useState(blank),
    [saved, save] = useState(blank),
    [open, show] = useState(false),
    [opt, consent] = useState(false);
  const [result, report] = useState<Report>(),
    [chat, append] = useState<string[]>([]),
    [busy, wait] = useState(false),
    [error, err] = useState(""),
    [step, progress] = useState(-1);
  const can =
      status === "Approved" &&
      active &&
      history[0]?.revisionStatus !== "locked",
    github = round?.allowedInputs.includes("github_repo") ?? false;
  useEffect(() => {
    let stop = false;
    api<{ round: Round }>("judge/rounds?competitionRoundId=" + real.id)
      .then((r) => {
        if (!stop) set(r.round);
      })
      .catch((e) => err(errorText(e)));
    if (
      location.hash === "#consent" &&
      history.some(
        (s) => s.judgeSubmission?.teamConsentStatus === "pending_team",
      )
    )
      show(true);
    return () => {
      stop = true;
    };
  }, [real.id, history]);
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
  ) {
    const f = new FormData();
    for (const [k, v] of Object.entries({
      ...base,
      question,
      roundId,
      lang: t("vi", "en"),
      history: JSON.stringify(history.slice(-6).map((x) => x.slice(0, 2000))),
    }))
      if (typeof v === "string" || v instanceof File) f.set(k, v);
    base.images.forEach((x) => f.append("images", x));
    return f;
  }
  function review(question = "") {
    if (!round || busy) return;
    const base = result ? { ...draft, draftText: saved.draftText } : draft;
    const q = (result ? draft.draftText : question).trim().slice(0, 2000);
    work(async () => {
      progress(0);
      const f = reviewForm(round.id, base, q, chat);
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
            if (result && q) append((c) => [...c, q, data.answer]);
            else {
              report(data);
              save(base);
            }
            write({ ...draft, draftText: "" });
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
    t("Soi đủ thang điểm BTC", "Review the full rubric"),
    t("Kiểm tra bản chạy thử thật", "Test the live demo"),
    t("Tìm tử huyệt dễ bị loại", "Identify critical gaps"),
    t("Thử 5 câu hỏi phản biện chuyên gia", "Practice 5 defense questions"),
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
        <small>{t(real.rules)}</small>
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
            "Đơn đăng ký đang chờ BTC duyệt — đội vẫn có thể soi bài trước tại đây",
            "Your application is pending. You can still review your draft here.",
          )}
        </p>
      )}
      {history[0]?.judgeSubmission?.teamConsentStatus === "pending_team" && (
        <button onClick={() => transfer(blank)}>
          {t("Xem lời mời lên thư viện", "Review nomination")}
        </button>
      )}
      {round ? (
        <div className={"preflight jstack " + (!result ? "welcome" : "")}>
          {!result && (
            <div className="flight-intro">
              <ScanLine size={35} />
              <h2>
                {t(
                  "Hôm nay, bạn muốn rà soát phần nào của bài thi?",
                  "What would you like to review today?",
                )}
              </h2>
              <p>
                {[
                  round.categoryType,
                  ...round.quickPicksJson.map((n) => n.label),
                ]
                  .map((x) => t(x))
                  .join(" · ")}
              </p>
            </div>
          )}
          {result && (
            <>
              <PreFlightReport
                result={result}
                answer={(k, q, text) =>
                  api<Report>(
                    "judge/stress-test",
                    reviewForm(
                      round.id,
                      saved,
                      `[Câu hỏi phản biện #${k}]: ${q}\n[Phản biện của đội]: ${text}`,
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
                    "Đưa bản nháp & link sang Nộp bài chính thức →",
                    "Transfer draft and links to official submission →",
                  )}
                </button>
                <button
                  onClick={() => {
                    report(undefined);
                    write(saved);
                    append([]);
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
            busy={busy}
            chat={!!result}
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
                  disabled={busy}
                  onClick={() => {
                    if (
                      draft.draftText ||
                      draft.demoUrl ||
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
        </div>
      ) : (
        <p>
          {t(
            "Chưa có thang điểm cho vòng này.",
            "No rubric yet for this round.",
          )}
        </p>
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
                    {["problem", "solution", "judgeHighlight", "takeaway"].map(
                      (k, i) => (
                        <p key={k}>
                          <b>
                            {
                              [
                                t("Bài toán", "Problem"),
                                t("Giải pháp", "Solution"),
                                t("Điểm nổi bật", "Judge highlight"),
                                t("Bài học", "Takeaway"),
                              ][i]
                            }
                          </b>{" "}
                          · {s.judgeSubmission?.review.showcaseSummaryJson[k]}
                        </p>
                      ),
                    )}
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
