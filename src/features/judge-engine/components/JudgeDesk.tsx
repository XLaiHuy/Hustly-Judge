"use client";
import { useEffect, useState } from "react";
import {
  RefreshCw,
  BookOpen,
  SlidersHorizontal,
  MessageSquareText,
} from "lucide-react";
import {
  api,
  errorText,
  Modal,
  Analysis,
  ExpertVerdict,
  CriterionHeading,
  ProbeCard,
  BadgeSelect,
  type Round,
  type Entry,
} from "./common";

import { AgentMcpDrawer } from "./AgentMcpDrawer";
import { Library } from "./Library";
import { Heatmap, Upload } from "./DeskActions";
import { RubricEditor } from "./Rubric";
import { advancingBadges, presets, total, scoreValues } from "../contracts";
import { useCopy } from "../i18n";
type Competition = {
  id: string;
  title: string;
  role: string;
  type: string;
  rounds: { id: string; name: string; judgeId?: string }[];
};
export function Desk({
  competitions,
  competitionId,
  roundId,
}: {
  competitions: Competition[];
  competitionId?: string;
  roundId?: string;
}) {
  const t = useCopy(),
    c = competitions.find((c) => c.id === competitionId),
    r = c?.rounds.find((r) => r.id === roundId);
  const manage = c?.role === "ADMIN" || c?.role === "OWNER",
    grade = manage || c?.role === "JUDGE";
  const [round, set] = useState<Round>(),
    [entries, list] = useState<Entry[]>([]),
    [id, select] = useState(""),
    [tab, filter] = useState(0),
    [msg, tell] = useState(""),
    [panel, show] = useState(""),
    [busy, wait] = useState(false),
    [revision, refresh] = useState(0);
  const [category, pick] = useState(c?.type ?? "Hackathon");
  const preview =
    busy && round && category !== round.categoryType
      ? presets[category as keyof typeof presets]?.rubric
      : undefined;
  async function run(work: () => Promise<void>) {
    wait(true);
    tell("");
    try {
      await work();
    } catch (e) {
      tell(errorText(e));
    } finally {
      wait(false);
    }
  }
  const rid = r?.judgeId;
  useEffect(() => {
    if (!rid) return;
    let active = true;
    Promise.all([
      api<{ round: Round }>("judge/rounds?desk=1&id=" + rid),
      api<{ submissions: Entry[] }>("judge/submissions?roundId=" + rid),
    ])
      .then(([a, b]) => {
        if (active) {
          set(a.round);
          pick(a.round.categoryType);
          list(b.submissions);
          select((id) => id || b.submissions[0]?.id || "");
        }
      })
      .catch((e) => tell(errorText(e)));
    return () => {
      active = false;
    };
  }, [rid, revision]);
  // Refresh the queue on focus without remounting the score editor or losing unsaved marks.
  useEffect(() => {
    if (!rid) return;
    let active = true;
    const update = () => {
      if (document.visibilityState !== "visible") return;
      api<{ submissions: Entry[] }>("judge/submissions?roundId=" + rid)
        .then((x) => {
          if (active) list(x.submissions);
        })
        .catch((e) => tell(errorText(e)));
    };
    window.addEventListener("focus", update);
    const timer = setInterval(update, 30000);
    return () => {
      active = false;
      window.removeEventListener("focus", update);
      clearInterval(timer);
    };
  }, [rid]);
  function sync() {
    refresh((x) => x + 1);
  }
  function visit(cid: string, rid?: string) {
    location.assign("?competitionId=" + cid + (rid ? "&roundId=" + rid : ""));
  }
  async function changed(next: Round, recheck = true) {
    set(next);
    pick(next.categoryType);
    show("");
    if (
      entries.length &&
      recheck &&
      confirm(
        t(
          "Rà lại toàn bộ bài theo thang điểm mới? Điểm người chấm được giữ nguyên.",
          "Recheck all entries? Human grades will be preserved.",
        ),
      )
    ) {
      await api("judge/recheck", {
        roundId: next.id,
        confirm: true,
        lang: t("vi", "en"),
      });
      sync();
    }
  }
  const selectedCount = entries.filter(
    (x) => x.review.decision === "selected_top_n",
  ).length;
  const results = entries.filter(
    (s) =>
      !tab ||
      (tab === 1
        ? s.triageReasons.some((x) =>
            ["broken_demo", "missing_evidence", "score_variance"].includes(x),
          )
        : s.triageReasons.includes(
            tab === 2 ? "borderline_top_n" : "similar_content",
          )),
  );
  const current = results.find((s) => s.id === id) ?? results[0];
  const titles: Record<string, string> = {
    rubric: t("Thang điểm, đề bài và lưu ý", "Rubric, Brief & Notes"),
    heat: t("Vấn đề thường gặp", "Common issues"),
    library: t("Thư viện bài làm", "Project library"),
    assistant: t("Trợ lý giám khảo", "Judge assistant"),
    upload: t("Nhập bài từ ngoài", "Import entries"),
  };
  return (
    <main className="judge desk jstack">
      <div className="jrow">
        <h1>{t("Judge Desk")}</h1>
        <select
          aria-label={t("Cuộc thi", "Competition")}
          value={competitionId}
          onChange={(e) => visit(e.target.value)}
        >
          {competitions.map((x) => (
            <option key={x.id} value={x.id}>
              {x.title}
            </option>
          ))}
        </select>
        <select
          aria-label={t("Vòng thi", "Round")}
          value={roundId}
          onChange={(e) => visit(competitionId!, e.target.value)}
        >
          {c?.rounds.map((x, i) => (
            <option key={x.id} value={x.id}>
              {x.name.startsWith("Round " + (i + 1))
                ? t(x.name)
                : t("Vòng", "Round") + " " + (i + 1) + " · " + t(x.name)}
            </option>
          ))}
        </select>
        <select
          aria-label={t("Thể loại", "Category")}
          disabled={!manage || busy}
          value={category}
          onChange={(e) => {
            const preset = e.target.value;
            pick(preset);
            if (round)
              run(async () => {
                let res: { round: Round };
                try {
                  res = await api<{ round: Round }>("judge/rounds", {
                    roundId: round.id,
                    preset,
                  });
                } catch (e) {
                  pick(round.categoryType);
                  throw e;
                }
                await changed(res.round);
              });
          }}
        >
          {Object.keys(presets).map((x) => (
            <option key={x} value={x}>
              {t(x)}
            </option>
          ))}
        </select>
      </div>
      {msg && <p role="status">{t(msg)}</p>}
      {busy && <progress />}
      {!round &&
        (!rid && manage && r ? (
          <button
            onClick={() =>
              run(async () => {
                await api("judge/rounds", {
                  competitionId,
                  competitionRoundId: r.id,
                  preset: category,
                });
                location.reload();
              })
            }
          >
            {t("Thiết lập vòng chấm", "Set up judging")}
          </button>
        ) : (
          <p>
            {rid
              ? t("Đang tải…", "Loading…")
              : t("Chưa có vòng chấm", "No judging round yet")}
          </p>
        ))}
      {round && (
        <>
          <div className="jrow" inert={!!preview}>
            {manage && (
              <button onClick={() => show("rubric")}>
                <SlidersHorizontal size={15} />
                {titles.rubric}
              </button>
            )}
            <button onClick={() => show("heat")}>{titles.heat}</button>
            <button onClick={() => show("library")}>
              <BookOpen size={15} />
              {titles.library}
            </button>
            {grade && current && (
              <button className="primary" onClick={() => show("assistant")}>
                <MessageSquareText size={15} />
                {titles.assistant}
              </button>
            )}
          </div>
          <div className="jgrid" inert={!!preview} aria-busy={!!preview}>
            <aside className="jcard jstack">
              <div className="between queue-head">
                <h3>
                  {t("Danh sách chấm", "Review queue")} · {entries.length}
                </h3>
                <span
                  className="slot-pill"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  Top {round.topN}:{" "}
                  <b>
                    {selectedCount}/{round.topN}
                  </b>
                </span>
                {manage && selectedCount >= round.topN && (
                  <small className="slot-warning" aria-live="polite">
                    {t(
                      "Đã đủ suất. Bỏ chọn một đội để thêm đội khác.",
                      "All slots are filled. Remove a team to add another.",
                    )}
                  </small>
                )}
              </div>
              <div className="jrow">
                {grade && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await api("judge/sync", {
                          roundId: round.id,
                          action: "sync",
                        });
                        sync();
                      })
                    }
                  >
                    <RefreshCw size={14} />
                    {t("Đồng bộ bài mới", "Sync submissions")}
                  </button>
                )}
                {manage && (
                  <button onClick={() => show("upload")}>
                    {titles.upload}
                  </button>
                )}
              </div>
              <div className="jrow">
                {[
                  t("Tất cả", "All"),
                  t("Cần chú ý", "Needs attention"),
                  t("Sát Top ", "Near Top ") + round.topN,
                  t("Ý tưởng tương tự", "Similar ideas"),
                ].map((x, i) => (
                  <button
                    key={x}
                    className={tab === i ? "selected" : ""}
                    onClick={() => filter(i)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              <div className="queue">
                {results.map((s) => (
                  <button
                    key={s.id}
                    className={current?.id === s.id ? "selected" : ""}
                    onClick={() => select(s.id)}
                  >
                    <strong>
                      {s.teamName}{" "}
                      {s.versionNumber > 1 && (
                        <small className="version">v{s.versionNumber}</small>
                      )}
                    </strong>
                    <b>{s.review.totalScore}</b>
                    <small>
                      {t(s.title)}
                      {s.review.decision === "selected_top_n"
                        ? " · Top " + round.topN
                        : s.review.decision === "not_selected"
                          ? " · " + t("Chưa qua vòng", "Not selected")
                          : null}
                    </small>
                  </button>
                ))}
              </div>
            </aside>
            {current ? (
              <Review
                key={current.id + JSON.stringify(round.rubricJson) + revision}
                s={current}
                preview={preview}
                round={round}
                grade={grade}
                manage={manage}
                selectedCount={selectedCount}
                refresh={sync}
              />
            ) : (
              <p>{t("Chưa có bài phù hợp", "No matching entries")}</p>
            )}
          </div>
          {panel && (
            <Modal
              title={titles[panel]}
              drawer={panel === "assistant" ? "drawer" : ""}
              close={() => show("")}
            >
              {panel === "rubric" && (
                <RubricEditor
                  round={round}
                  done={(r, b) => run(() => changed(r, b))}
                />
              )}
              {panel === "heat" && <Heatmap round={round} manage={manage} />}
              {panel === "library" && (
                <Library
                  competitionId={round.competitionId}
                  round={round}
                  manage={manage}
                  update={set}
                />
              )}
              {panel === "upload" && (
                <Upload
                  round={round}
                  done={(id) => {
                    select(id);
                    filter(0);
                    show("");
                    sync();
                  }}
                />
              )}
              {panel === "assistant" && current && (
                <AgentMcpDrawer round={round} entry={current} />
              )}
            </Modal>
          )}
        </>
      )}
    </main>
  );
}
function Review({
  preview,
  s,
  round,
  grade,
  manage,
  selectedCount,
  refresh,
}: {
  preview?: Round["rubricJson"];
  s: Entry;
  round: Round;
  grade: boolean;
  manage: boolean;
  selectedCount: number;
  refresh: () => void;
}) {
  const t = useCopy(),
    r = s.review,
    criteria = preview ?? round.rubricJson,
    d = s.structuredDossierJson ?? { problem: s.rawText };
  const [draftScores, mark] = useState(
      scoreValues(criteria, r.aiScoresJson, r.humanScoresJson),
    ),
    [feedback, write] = useState(r.humanFeedback ?? ""),
    [draftBadge, choose] = useState<string>(),
    [active, expand] = useState(-1),
    [hint, note] = useState(""),
    [msg, tell] = useState(""),
    [busy, wait] = useState(false);
  const advancing = r.decision === "selected_top_n";
  const selectedBadge = draftBadge ?? r.showcaseBadge;
  const badge =
    !advancing && advancingBadges.has(selectedBadge) ? "none" : selectedBadge;
  // Preserve unsaved scores until the server commits the new rubric.
  const scores = preview
    ? scoreValues(preview, r.aiScoresJson, r.humanScoresJson)
    : draftScores;
  const [details, setDetails] = useState(r.aiCriteriaDetailsJson),
    [ai, setRecheck] = useState<{ mode: string; reason: string | null }>();
  const selected = details?.find((x) => x.name === criteria[active]?.name);
  async function act(path: string, data: object, method = "POST") {
    wait(true);
    setRecheck(undefined);
    tell("");
    try {
      const res = await api<{
        results: {
          details: NonNullable<typeof details>;
          mode: string;
          provider: string;
          reason: string | null;
        }[];
      }>("judge/" + path, { submissionId: s.id, ...data }, method);
      if (path === "recheck") {
        const x = res.results[0];
        setRecheck(x);
        if (!r.humanScoresJson)
          mark((old) =>
            old.map((v, i) =>
              criteria[i].name === x.details[0].name &&
              v ===
                r.aiScoresJson.find((a) => a.name === x.details[0].name)?.score
                ? x.details[0].score
                : v,
            ),
          );
        setDetails([
          ...(details ?? []).filter((d) => d.name !== x.details[0].name),
          ...x.details,
        ]);
      } else refresh();
    } catch (e) {
      tell(errorText(e));
    } finally {
      wait(false);
    }
  }
  const save = (decision: string) =>
    act("evaluate", { decision, feedback, scores }, "PATCH");
  return (
    <>
      <section className="jcard jstack">
        <div className="jrow">
          <h2>{t(s.title)}</h2>
          {s.revisionStatus === "locked" ? (
            <small className="version">{t("Đã khóa", "Locked")}</small>
          ) : (
            s.versionNumber > 1 && (
              <small className="version">
                {t("Bản", "Version")} v{s.versionNumber}
              </small>
            )
          )}
        </div>
        {s.demoUrl && (
          <div>
            <ProbeCard probe={s.webProbeJson} />
            {grade && (
              <button disabled={busy} onClick={() => act("probe", {})}>
                {t("Kiểm tra bản chạy thử", "Test demo")}
              </button>
            )}
          </div>
        )}
        {s.similarRefsJson.map((x, i) => (
          <div className="jcard" key={i}>
            {t("Ý tương tự", "Similar idea")} · {x.teamName}
            <p>{t(x.content)}</p>
          </div>
        ))}
        {selected && (
          <div className="highlight">
            <b>
              {t(selected.name)} · {t(selected.verdict)}
            </b>
            <p>{selected.evidenceQuote || t("Thiếu dẫn chứng")}</p>
          </div>
        )}
        {[
          t("Vấn đề và nhu cầu", "Problem & insight"),
          t("Giải pháp và điểm khác biệt", "Solution & differentiation"),
          t("Dẫn chứng và kế hoạch", "Evidence & plan"),
          t("Tài liệu đính kèm", "Attachments"),
        ].map((title, i) => (
          <div key={i}>
            <h3>
              {i + 1}. {title}
            </h3>
            {i === 3 ? (
              <>
                {s.sourceSubmissionId && (
                  <a href={"/api/judge/attachment?submissionId=" + s.id}>
                    {t(
                      "Tải tài liệu hoặc ghi chú",
                      "Download document or notes",
                    )}{" "}
                    ↓<br />
                  </a>
                )}
                {[
                  ...new Set([
                    s.demoUrl,
                    s.repoUrl,
                    s.slideOrDriveUrl,
                    s.sourceSubmission?.link,
                  ]),
                ].map((v, j) =>
                  v && /^https?:\/\//i.test(v) ? (
                    <a key={j} href={v} target="_blank" rel="noreferrer">
                      {v} ↗<br />
                    </a>
                  ) : null,
                )}
                <details>
                  <summary>{t("Văn bản gốc", "Source text")}</summary>
                  {s.rawText}
                </details>
              </>
            ) : (
              [[d.problem], [d.solution], [d.evidence, d.plan]][i].map(
                (v, j) => (
                  <p
                    key={j}
                    className={
                      selected?.evidenceQuote &&
                      (v?.includes(selected.evidenceQuote) ||
                        (v && selected.evidenceQuote.includes(v)))
                        ? "highlight"
                        : ""
                    }
                  >
                    {t(v) || "—"}
                  </p>
                ),
              )
            )}
          </div>
        ))}
      </section>
      <section className="jcard jstack">
        <div className="jrow between">
          <h3>{t("Chấm điểm", "Scorecard")}</h3>
          <b className="score-num">{total(criteria, scores)}/100</b>
        </div>
        {details?.length ? (
          <ExpertVerdict
            details={details}
            ai={ai ?? { mode: r.aiMode, reason: r.aiModeReason }}
            compact
          />
        ) : null}
        {criteria.map((c, i) => {
          const detail = details?.find((x) => x.name === c.name);
          return (
            <div className="criterion" key={c.name}>
              <button
                className="criterion-title"
                aria-expanded={active === i}
                onClick={() => {
                  expand(active === i ? -1 : i);
                  note("");
                }}
              >
                <CriterionHeading
                  {...c}
                  score={detail?.score ?? scores[i]}
                  verdict={detail?.verdict}
                />
                <span>{active === i ? "−" : "+"}</span>
              </button>
              <div className="scale">
                {[1, 2, 3, 4, 5].map((v) => (
                  <button
                    key={v}
                    className={scores[i] === v ? "selected" : ""}
                    disabled={!grade || busy}
                    onClick={() =>
                      mark(scores.map((x, j) => (i === j ? v : x)))
                    }
                  >
                    {v}
                  </button>
                ))}
              </div>
              {active === i && (
                <div className="jstack">
                  {detail && <Analysis item={detail} />}
                  {grade && (
                    <>
                      <input
                        value={hint}
                        placeholder={t(
                          "Nội dung cần kiểm tra",
                          "Review instruction",
                        )}
                        onChange={(e) => note(e.target.value)}
                      />
                      <button
                        disabled={busy}
                        onClick={() =>
                          act("recheck", {
                            criterionName: c.name,
                            instruction: hint,
                            lang: t("vi", "en"),
                          })
                        }
                      >
                        {t("Rà lại tiêu chí này", "Recheck this criterion")}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
        <label>
          {t("Nhận xét", "Feedback")} · {r.gradedByName}
          <textarea
            disabled={!grade}
            value={feedback}
            onChange={(e) => write(e.target.value)}
          />
        </label>
        {msg && <p role="alert">{t(msg)}</p>}
        {grade && (
          <button
            disabled={busy}
            onClick={() => save(manage ? r.decision : "pending")}
          >
            {t("Lưu điểm chấm", "Save scores")}
          </button>
        )}
        {manage && (
          <>
            <div className="jrow">
              <button
                disabled={busy}
                onClick={() => save(advancing ? "pending" : "selected_top_n")}
                className={advancing ? "" : "primary"}
              >
                {advancing
                  ? t("Bỏ chọn khỏi Top ", "Remove from Top ") + round.topN
                  : t("Chọn vào Top ", "Select for Top ") + round.topN}
              </button>
              <button disabled={busy} onClick={() => save("not_selected")}>
                {t("Chưa qua vòng", "Not selected")}
              </button>
            </div>
            {selectedCount >= round.topN && !advancing && (
              <small className="slot-warning" aria-live="polite">
                {t(
                  `Đã đủ ${round.topN}/${round.topN} suất — bỏ chọn 1 đội trước khi thêm.`,
                  `All ${round.topN}/${round.topN} slots are filled — remove one team first.`,
                )}
              </small>
            )}
            {s.sourceSubmissionId && s.revisionStatus === "locked" && (
              <button
                disabled={busy}
                onClick={() => act("sync", { action: "reopen" })}
              >
                {t("Mở lại cho đội nộp bổ sung", "Reopen for resubmission")}
              </button>
            )}
            <div>
              {t("Nhãn thư viện", "Library badge")} · {t(s.teamConsentStatus)}
              <BadgeSelect
                value={badge}
                onChange={choose}
                n={round.topN}
                advancing={advancing}
              />
            </div>
            <button
              disabled={busy}
              onClick={() => act("consent", { showcaseBadge: badge })}
            >
              {badge === "none"
                ? t("Gỡ đề cử", "Remove nomination")
                : t("Đề cử lên Thư viện", "Nominate for library")}
            </button>
          </>
        )}
      </section>
    </>
  );
}
