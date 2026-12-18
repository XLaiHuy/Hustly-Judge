"use client";
import { useEffect, useState, useRef } from "react";
import {
  api,
  JudgeHeader,
  Modal,
  Tag,
  probeLabel,
  errorText,
  type Round,
  type Entry,
} from "./common";
import { total, scoreValues } from "../contracts";
import { ScoreSummary } from "./Charts";
import { RubricEditor } from "./Rubric";
import { AgentMcpDrawer } from "./AgentMcpDrawer";
import { Upload, Heatmap } from "./DeskActions";

function flag(s: Entry, i: number) {
  const f = s.triageReasons;
  return [
    true,
    f.includes("missing_evidence") || f.includes("broken_demo"),
    f.includes("borderline_top_n"),
    f.includes("similar_content"),
    f.includes("score_variance"),
  ][i];
}
function primary(s: Entry) {
  return [2, 1, 3, 4].find((i) => flag(s, i)) ?? 5;
}
export function Desk({
  roundId,
  competitions,
}: {
  roundId?: string;
  competitions: { id: string; title: string; roundId?: string }[];
}) {
  const [round, change] = useState<Round>(),
    [rows, list] = useState<Entry[]>([]),
    [id, open] = useState(""),
    [draftScores, setDraftScores] = useState<Record<string, number[]>>({}),
    [filter, choose] = useState(0),
    [search, query] = useState(""),
    [modal, show] = useState(""),
    [msg, notify] = useState(""),
    [busy, wait] = useState(false);
  const [competitionId, pick] = useState(
    competitions.find((c) => c.roundId === roundId)?.id ?? competitions[0]?.id,
  );
  async function refresh(rid: string, focus?: string) {
    const data = await api<{ submissions: Entry[] }>(
      "judge/submissions?roundId=" + encodeURIComponent(rid),
    );
    list(data.submissions);
    if (focus) open(focus);
  }
  useEffect(() => {
    if (!roundId) return;
    api<{ round: Round }>(
      "judge/rounds?desk=1&id=" + encodeURIComponent(roundId),
    )
      .then(async (r) => {
        change(r.round);
        await refresh(r.round.id);
      })
      .catch((e) => notify(errorText(e)));
  }, [roundId]);
  useEffect(() => {
    if (!msg) return;
    const timer = setTimeout(() => notify(""), 3500);
    return () => clearTimeout(timer);
  }, [msg]);
  const selector = (
    <select
      aria-label="Cuộc thi"
      value={competitionId}
      onChange={(e) => {
        const c = competitions.find((x) => x.id === e.target.value)!;
        if (c.roundId) location.assign("?roundId=" + c.roundId);
        else {
          notify("");
          pick(c.id);
          change(undefined);
        }
      }}
    >
      {competitions.map((c) => (
        <option value={c.id} key={c.id}>
          {c.title}
        </option>
      ))}
    </select>
  );
  if (!round)
    return (
      <main className="judge wrap stack">
        <h1>Judge Desk</h1>
        {msg ||
          (!competitionId ? (
            <a href="/create-competition">Tạo cuộc thi để mở vòng chấm →</a>
          ) : competitions.find((c) => c.id === competitionId)?.roundId ? (
            "Đang tải vòng chấm…"
          ) : (
            <>
              {selector}
              <button
                className="btn"
                onClick={() =>
                  api<{ round: Round }>("judge/rounds", {
                    competitionId,
                    name: competitions.find((c) => c.id === competitionId)
                      ?.title,
                    preset: "Hackathon",
                  })
                    .then((r) => location.assign("?roundId=" + r.round.id))
                    .catch((e) => notify(errorText(e)))
                }
              >
                Tạo vòng chấm
              </button>
            </>
          ))}
      </main>
    );

  const labels = ["Tất cả", "Lỗi", "Sát Top " + round.topN, "Trùng"];
  const filtered = rows.filter(
    (s) =>
      flag(s, filter) &&
      (s.teamName + " " + s.title)
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const current = filtered.find((s) => s.id === id) ?? filtered[0];
  const close = () => show("");
  const values = (s: Entry) =>
    draftScores[s.id] ??
    scoreValues(
      round.rubricJson,
      s.review.aiScoresJson,
      s.review.humanScoresJson,
    );
  return (
    <main>
      <div className="judge">
        <JudgeHeader
          competitionId={round.competitionId}
          showDrawer={() => show("agent")}
          disabled={!current}
        />
        <div id="btcView" className="wrap view-enter">
          <div
            className="between"
            style={{ marginBottom: 14, flexWrap: "wrap" }}
          >
            <div className="row" style={{ gap: 10 }}>
              <h1 style={{ margin: 0, fontSize: 20 }}>{round.name}</h1>
            </div>
            <div className="row">
              <select
                id="presetSelect"
                style={{ width: "auto", height: 36, padding: "0 12px" }}
                aria-label="Preset"
                value={round.categoryType}
                disabled={busy}
                onChange={async (e) => {
                  wait(true);
                  try {
                    const data = await api<{ round: Round }>("judge/rounds", {
                      roundId: round.id,
                      preset: e.target.value,
                    });
                    setDraftScores({});
                    change(data.round);
                    await refresh(round.id);
                    notify(
                      "Đã đổi barem. Hãy kiểm tra lại điểm theo tiêu chí mới.",
                    );
                  } catch (error) {
                    notify(errorText(error));
                  } finally {
                    wait(false);
                  }
                }}
              >
                <option>Hackathon</option>
                <option value="Case">Case Marketing</option>
                <option value="Custom">Phim ngắn</option>
              </select>
              <button
                className="btn"
                id="openRubricBtn"
                onClick={() => show("rubric")}
              >
                Thang điểm &amp; Lưu ý
              </button>
              <button
                className="btn"
                id="openHeatmapBtn"
                onClick={() => show("heat")}
              >
                Lỗi hay gặp cả giải
              </button>
            </div>
          </div>
          {msg && (
            <div className="toast-stack" role="status">
              <div className="toast">{msg}</div>
            </div>
          )}
          <div className="desk-split">
            <aside className="rail-left">
              <div className="between" style={{ flexWrap: "nowrap" }}>
                <div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
                  <strong style={{ fontSize: 14, whiteSpace: "nowrap" }}>
                    Danh sách chấm
                  </strong>
                  <span className="tab-count" id="queueCount">
                    {rows.length}
                  </span>
                </div>
                <button
                  className="btn btn-sm"
                  id="addPdfBtn"
                  onClick={() => show("upload")}
                >
                  + Thêm
                </button>
              </div>
              <div className="filter-pills" id="queueFilterPills">
                {labels.map((name, i) => (
                  <button
                    key={name}
                    className={"f-pill" + (filter === i ? " active" : "")}
                    aria-pressed={filter === i}
                    onClick={() => choose(i)}
                  >
                    {`${name} · ${rows.filter((s) => flag(s, i)).length}`}
                  </button>
                ))}
              </div>
              <input
                type="text"
                id="qSearch"
                aria-label="Tìm đội"
                placeholder="Tìm tên đội hoặc bài thi..."
                value={search}
                onChange={(e) => query(e.target.value)}
              />
              <div
                id="qList"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                  borderTop: "1px solid var(--hairline)",
                  paddingTop: 10,
                  overflowY: "auto",
                }}
              >
                {filtered.map((s) => {
                  const chosen = s.review.decision === "selected_top_n";
                  return (
                    <button
                      className={"q-row" + (s === current ? " active" : "")}
                      key={s.id}
                      onClick={() => open(s.id)}
                      title={s.title}
                    >
                      <span className="between">
                        <span
                          className="row"
                          style={{ gap: 8, flexWrap: "nowrap" }}
                        >
                          <span
                            className="dot"
                            style={{
                              background: [
                                "",
                                "var(--red)",
                                "var(--amber)",
                                "var(--blue)",
                                "var(--brand)",
                                "var(--green)",
                              ][primary(s)],
                            }}
                          />
                          <strong style={{ fontSize: 14 }}>{s.teamName}</strong>
                        </span>
                        <span
                          className={"mono xs " + (chosen ? "badge-ok" : "dim")}
                          style={
                            chosen
                              ? { padding: "2px 8px", borderRadius: 6 }
                              : undefined
                          }
                        >
                          {chosen
                            ? "Top N"
                            : s.review.decision === "not_selected"
                              ? "Loại"
                              : Math.round(total(round.rubricJson, values(s)))}
                        </span>
                      </span>
                    </button>
                  );
                })}
                {rows.some((s) => flag(s, 4)) && (
                  <button
                    className={"f-pill" + (filter === 4 ? " active" : "")}
                    aria-pressed={filter === 4}
                    onClick={() => choose(filter === 4 ? 0 : 4)}
                  >
                    Lệch điểm · {rows.filter((s) => flag(s, 4)).length}
                  </button>
                )}
              </div>
            </aside>
            {current ? (
              <Review
                key={current.id + JSON.stringify(round.rubricJson)}
                entry={current}
                scores={values(current)}
                set={(next) =>
                  setDraftScores((prev) => ({ ...prev, [current.id]: next }))
                }
                round={round}
                drawer={modal === "agent"}
                close={close}
                notify={notify}
                refresh={() => refresh(round.id)}
              />
            ) : (
              <section className="canvas-center stack" style={{ alignItems: "flex-start", gap: 8 }}>
                <h2 style={{ margin: 0 }}>Chưa có bài nộp</h2>
                <p className="muted" style={{ maxWidth: 520 }}>
                  Khi đội gửi bài trong tab Rounds &amp; submit, bài sẽ xuất hiện ở đây để BTC kiểm tra, chấm điểm và gửi feedback.
                </p>
                <a className="btn btn-primary" href={"/c/" + round.competitionId}>
                  Mở trang cuộc thi →
                </a>
              </section>
            )}
          </div>
        </div>
        {modal === "rubric" && (
          <Modal title="Thang điểm & Lưu ý cho thí sinh" close={close}>
            <RubricEditor
              round={round}
              saved={(r) => {
                setDraftScores({});
                change(r);
                refresh(r.id).catch((e) => notify(errorText(e)));
                close();
                notify("Đã lưu barem và lưu ý công khai.");
              }}
            />
          </Modal>
        )}
        {modal === "heat" && (
          <Modal title="Lỗi hay gặp cả giải (ẩn danh)" close={close}>
            <Heatmap roundId={round.id} />
          </Modal>
        )}
        {modal === "upload" && (
          <Modal title="Nạp bài thi" close={close}>
            <Upload
              round={round}
              done={(focus, mode) => {
                close();
                choose(0);
                query("");
                notify(
                  mode === "manual"
                    ? "Đã nạp · Chấm thủ công, AI không khả dụng."
                    : "Đã nạp · AI đã đề xuất điểm.",
                );
                refresh(round.id, focus).catch((e) => notify(errorText(e)));
              }}
            />
          </Modal>
        )}
      </div>
    </main>
  );
}
function Review({
  entry: s,
  scores,
  set,
  round,
  drawer,
  close,
  notify,
  refresh,
}: {
  entry: Entry;
  scores: number[];
  set: (next: number[]) => void;
  round: Round;
  drawer: boolean;
  close: () => void;
  notify: (s: string) => void;
  refresh: () => Promise<void>;
}) {
  const { review, webProbeJson: probe } = s,
    r = round.rubricJson;
  const [idx, select] = useState(0),
    [note, write] = useState(review.humanFeedback ?? review.aiFeedback),
    [share, check] = useState(review.optInShowcase),
    [busy, wait] = useState(false);
  const pages = useRef<HTMLDivElement>(null);
  const rows = r.map((c) => review.aiScoresJson.find((a) => a.name === c.name));
  const [key, highlight] = useState<string | null | undefined>(
    rows[0]?.chunkKey,
  );
  function jump(target?: string | null) {
    highlight(target);
    if (target)
      pages.current
        ?.querySelector("#" + CSS.escape(target))
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function focus(i: number) {
    select(i);
    jump(rows[i]?.chunkKey);
  }
  async function update(decision?: string) {
    wait(true);
    try {
      if (decision)
        await api(
          "judge/evaluate",
          {
            submissionId: s.id,
            scores,
            feedback: note,
            optInShowcase: share,
            decision,
          },
          "PATCH",
        );
      else await api("judge/probe", { submissionId: s.id });
      await refresh();
      notify(
        decision
          ? "Đã lưu đánh giá cho " + s.teamName
          : "Đã kiểm tra lại link demo.",
      );
    } catch (e) {
      notify(errorText(e));
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <section className="canvas-center">
        <div className="between">
          <h2 id="docTitle" style={{ margin: 0, fontSize: 18.5 }}>
            {`${s.teamName} — ${s.title}`}
          </h2>
          <Tag
            id="docStatus"
            tone={
              review.decision === "selected_top_n"
                ? "ok"
                : review.decision === "pending"
                  ? ""
                  : "err"
            }
          >
            {review.decision === "selected_top_n"
              ? "Top N"
              : review.decision === "pending"
                ? "Chưa chốt"
                : "Chưa qua vòng"}
          </Tag>
        </div>
        <div
          className="probe-bar"
          title={
            String(probe?.status) === "sample"
              ? "Mẫu giả lập · " + s.demoUrl
              : (s.demoUrl ?? undefined)
          }
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="row" style={{ gap: 8 }}>
              <span
                className="dot"
                id="probeDot"
                style={{
                  background: !probe
                    ? "var(--dim)"
                    : probe.isBrokenOrStatic
                      ? "var(--red)"
                      : "var(--green)",
                }}
              />
              <strong style={{ fontSize: 14 }}>Kiểm tra bản chạy thử</strong>
              <Tag
                id="probeTag"
                tone={!probe ? "" : probe.isBrokenOrStatic ? "err" : "ok"}
              >
                {probeLabel(probe)}
              </Tag>
            </div>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            id="reprobeBtn"
            disabled={!s.demoUrl || busy}
            onClick={() => update()}
          >
            Kiểm tra lại
          </button>
        </div>
        {probe?.screenshotDataUrl && (
          <details className="xs muted">
            <summary>
              Xem ảnh Chromium · {probe.consoleErrors.length} lỗi console
            </summary>
            <img
              style={{ maxWidth: 320, width: "100%" }}
              src={probe.screenshotDataUrl}
              alt="Ảnh chụp demo"
            />
            <div>{probe.visionSummary || probe.reason}</div>
            <div>{probe.consoleErrors.join(" · ")}</div>
          </details>
        )}
        {s.repoInspectJson && (
          <details>
            <summary>GitHub · {s.repoInspectJson.status}</summary>
            <p>{s.repoInspectJson.topFiles?.join(", ")}</p>
            {s.repoInspectJson.readmeExcerpt}
          </details>
        )}
        {s.similarRefsJson.length > 0 && (
          <details>
            <summary className="accent">
              Có đoạn nội dung tương tự để giám khảo rà lại
            </summary>
            {s.similarRefsJson.map((x) => (
              <p key={x.teamName}>
                {x.teamName} · {x.content}
              </p>
            ))}
          </details>
        )}

        <div id="pdfPages" className="doc-sheet" ref={pages}>
          {[...new Set(s.chunks.map((c) => c.pageNumber))].map((n) => (
            <div key={n} className="page-block">
              <div className="page-head">
                <span className="page-label">Trang {n}</span>
              </div>
              <div className="page-body">
                {s.chunks
                  .filter((c) => c.pageNumber === n)
                  .map((c) => {
                    const cited = c.chunkKey === key,
                      missing =
                        c.content.trim().startsWith("[") &&
                        c.content.trim().endsWith("]");
                    return (
                      <div
                        id={c.chunkKey}
                        key={c.chunkKey}
                        className={
                          "passage" +
                          (cited ? " cited" : "") +
                          (missing ? " missing-ev" : "")
                        }
                      >
                        {(cited || missing) && (
                          <div
                            className="row"
                            style={{ gap: 8, marginBottom: 8 }}
                          >
                            {cited && (
                              <span className="cite-tag">
                                {rows[idx]?.chunkKey === key
                                  ? r[idx].name + " · " + r[idx].weight + "%"
                                  : key}
                              </span>
                            )}
                            {missing && (
                              <span className="missing-tag">
                                Thiếu dẫn chứng
                              </span>
                            )}
                          </div>
                        )}
                        <div style={{ fontSize: 15, lineHeight: 1.75 }}>
                          {missing ? c.content.trim().slice(1, -1) : c.content}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </section>
      <aside className="rail-right">
        <ScoreSummary rubric={r} scores={scores} />
        <div
          id="critRows"
          style={{ display: "flex", flexDirection: "column", gap: 8 }}
        >
          {r.map((c, i) => (
            <div
              key={c.name}
              className={"crit-card" + (idx === i ? " active" : "")}
              onClick={() => focus(i)}
              title={rows[i]?.note}
            >
              <div className="between">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    focus(i);
                  }}
                >
                  <strong
                    style={{ fontSize: 14 }}
                  >{`${c.name} · ${c.weight}%`}</strong>
                </button>
                <div className="seg-15" role="group" aria-label={c.name}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      type="button"
                      key={n}
                      className={scores[i] === n ? "active" : ""}
                      aria-pressed={scores[i] === n}
                      onClick={(e) => {
                        e.stopPropagation();
                        select(i);
                        highlight(rows[i]?.chunkKey);
                        set(scores.map((v, j) => (j === i ? n : v)));
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div
          className="stack"
          style={{
            borderTop: "1px solid var(--hairline)",
            paddingTop: 14,
            marginTop: "auto",
          }}
        >
          <textarea
            id="fbInput"
            rows={4}
            aria-label="Nhận xét"
            placeholder="Viết vài dòng nhận xét gửi lại cho nhóm..."
            value={note}
            onChange={(e) => write(e.target.value)}
          />
          <label className="optin-label">
            <input
              type="checkbox"
              id="optInCheck"
              checked={share}
              onChange={(e) => check(e.target.checked)}
            />
            <span>
              Cho phép đưa tóm tắt lên Thư viện bài làm (khi nhóm đồng ý)
            </span>
          </label>
          <div className="row">
            <button
              className="btn btn-primary"
              style={{ flex: 1 }}
              id="approveBtn"
              title={"Top " + round.topN}
              disabled={busy}
              onClick={() => update("selected_top_n")}
            >
              Chọn vào Top N
            </button>
            <button
              className="btn"
              id="rejectBtn"
              disabled={busy}
              onClick={() => update("not_selected")}
            >
              Chưa qua vòng
            </button>
          </div>
        </div>
      </aside>
      {drawer && (
        <AgentMcpDrawer
          close={close}
          round={round}
          text={s.rawText}
          url={s.demoUrl}
          apply={write}
          jump={jump}
        />
      )}
    </>
  );
}
