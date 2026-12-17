"use client";
import { useEffect, useState, useRef, type ReactNode } from "react";
import { AgentMcpDrawer } from "./AgentMcpDrawer";
import {
  JudgeHeader,
  api,
  probeLabel,
  Tag,
  errorText,
  Modal,
  type Round,
} from "./common";
import type { stressTestDraft } from "../judgeOrchestrator";
import type { Context } from "../../registry";

type Result = Awaited<ReturnType<typeof stressTestDraft>>;
const sample =
  "Nhóm làm chatbot AI trả lời thể lệ cuộc thi 24/7 từ Booklet PDF, và thu thập toàn bộ bài nộp Google Drive các mùa trước để huấn luyện.";
const caseDraft =
  "Đội đề xuất tặng mã giảm giá 30% trên TikTok Shop để chứng minh khách Gen Z ưu tiên chất lượng.";
export function PreFlight({
  competitionId,
  children,
}: Context & { children: ReactNode }) {
  const [round, set] = useState<Round | null>(),
    [other, swap] = useState(false),
    [error, notify] = useState("");
  useEffect(() => {
    const cancel = new AbortController();
    api<{ round: Round | null }>(
      "judge/rounds?" +
        (other
          ? "id=case-2026"
          : "competitionId=" + encodeURIComponent(competitionId)),
    )
      .then((r) => {
        if (!cancel.signal.aborted) set(r.round);
      })
      .catch((e) => notify(errorText(e)));
    return () => cancel.abort();
  }, [competitionId, other]);
  if (!round)
    return (
      <div className="judge">
        <div className="wrap">
          {children}
          {error ||
            (round === null
              ? "BTC chưa mở vòng Pre-Flight."
              : "Đang tải barem…")}
        </div>
      </div>
    );
  return (
    <Student
      key={round.id}
      round={round}
      swap={competitionId === "demo-1" ? () => swap(!other) : undefined}
      other={other}
      navigation={children}
    />
  );
}
function Student({
  round,
  swap,
  other,
  navigation,
}: {
  navigation: ReactNode;
  round: Round;
  swap?: () => void;
  other: boolean;
}) {
  const [text, write] = useState(
      round.id === "hack-2026"
        ? sample
        : round.id === "case-2026"
          ? caseDraft
          : "",
    ),
    [url, link] = useState(""),
    [repo, git] = useState(""),
    [small, toggle] = useState(false),
    [example, preview] = useState(
      round.id === "hack-2026" || round.id === "case-2026",
    );
  const [drawer, open] = useState(false),
    [chat, view] = useState(false);
  const [busy, wait] = useState(false),
    [result, finish] = useState<Result>(),
    [question, ask] = useState(""),
    [messages, show] = useState<{ user?: boolean; body: string }[]>([]),
    [history, remember] = useState<string[]>([]),
    [pending, status] = useState("");
  const feed = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [messages, pending, result, chat]);
  function reset() {
    finish(undefined);
    remember([]);
    show([]);
    preview(false);
    view(false);
  }
  async function run(input = "", nextText = text, nextUrl = url) {
    wait(true);
    view(Boolean(input));
    ask("");
    preview(false);
    finish(undefined);
    status("Đang đối chiếu…");
    if (input) show((m) => [...m, { user: true, body: input }]);
    else remember([]);
    try {
      const response = await fetch("/api/judge/stress-test", {
        method: "POST",
        headers: {
          Accept: "text/event-stream",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          roundId: round.id,
          draftText: nextText,
          demoUrl: nextUrl,
          repoUrl: repo,
          smallPool: small,
          question: input,
          history: input ? history : [],
        }),
      });
      if (!response.ok || !response.body)
        throw Error("Kiểm tra lại tóm tắt và các đường dẫn.");
      const reader = response.body
        .pipeThrough(new TextDecoderStream())
        .getReader();
      let buffer = "",
        received = false;
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        buffer += part.value;
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";
        for (const event of events) {
          const [kind, payload] = event.split("\n");
          const data = JSON.parse(payload.slice(6));
          if (kind === "event: error") throw Error(data.reason);
          if (kind === "event: result") {
            received = true;
            finish(data);
            show((m) => [...m, { body: data.answer || data.lines.join("\n") }]);
            if (input) remember((h) => [...h, input].slice(-6));
          } else if (kind === "event: progress" || kind === "event: chunk")
            status(data);
        }
      }
      if (!received) throw Error("Luồng phản hồi bị ngắt. Hãy thử lại.");
    } catch (e) {
      view(true);
      show((m) => [...m, { body: errorText(e) }]);
    } finally {
      status("");
      wait(false);
    }
  }

  const sim = result?.similarity;
  const isCase = round.categoryType === "Case";
  const demo = example && (isCase || round.categoryType === "Hackathon");
  const locked = small || sim?.locked;
  const percent = locked
    ? 0
    : (sim?.percent ?? (demo ? (isCase ? 46 : 58) : 0));
  const risk = result?.dataPolicy.startsWith("Rủi ro") ?? (demo && !isCase);
  const budget = /ngân sách|15 triệu/i.test(text);
  const ready = Boolean(text.trim()) && !busy;
  const urlOk = result?.probe && !result.probe.isBrokenOrStatic;
  const fixes = result?.quickFixes ?? [];
  const fix = fixes.find((f) => f.field === "draftText")?.value;
  const demoText = isCase
    ? "Đội chạy thử nghiệm so sánh trực tiếp ở cùng mức giá trên TikTok Shop với ngân sách 15 triệu trong 3 tuần để chứng minh khách chọn vì chất lượng."
    : "Nhóm làm công cụ Judge Desk giúp BTC chấm theo từng tiêu chí kèm trích dẫn trang PDF và tự kiểm tra link demo, chỉ nhận các bài đội chủ động opt-in.";
  const changeDraft = demo ? demoText : fix;
  const linkFix = demo
    ? "https://playwright.dev/"
    : fixes.find((f) => f.field === "demoUrl")?.value;
  const waiting = !demo && !result;
  const checks: Check[] = demo
    ? isCase
      ? [
          {
            title: "Insight · 30%",
            tone: "err",
            badge: "Dễ bị bắt bẻ",
            label: "Cập nhật luôn vào bài",
            value: demoText,
          },
          {
            title: "Tài chính · 25%",
            tone: "warn",
            badge: "Thiếu số",
            label: "Thêm mức 15 triệu",
            value:
              text +
              " Ngân sách gói gọn 15 triệu trong 3 tuần (tối đa 8% doanh thu).",
          },
          {
            title: "Link minh họa",
            tone: "warn",
            badge: "Chưa bấm được",
            label: "Gắn link chạy thật",
            url: true,
            value: linkFix,
          },
        ]
      : [
          {
            title: "Tính thực tế · 25%",
            tone: "err",
            badge: "Vướng quyền",
            label: "Đổi sang dữ liệu Opt-in",
            value: demoText,
          },
          {
            title: "Sáng tạo · 15%",
            tone: "err",
            badge: "Đụng hàng",
            label: "Chuyển sang Judge Desk",
            value: demoText,
          },
          {
            title: "Prototype · 20%",
            tone: "warn",
            badge: "Ảnh tĩnh",
            label: "Gắn link chạy thật",
            url: true,
            value: linkFix,
          },
        ]
    : round.rubricJson.map((c, i) => {
        const draft = i === 0 && changeDraft;
        const link = c.name === "Prototype" && linkFix;
        return {
          title: c.name + " · " + c.weight + "%",
          tone: waiting ? "" : draft ? "err" : link ? "warn" : "blue",
          badge: waiting
            ? "Chưa soi"
            : draft
              ? "Cần chỉnh"
              : link
                ? "Cần URL"
                : "Đã rà soát",
          message: result?.lines[i]?.replace(c.name + " · ", ""),
          url: Boolean(link),
          value: link || draft || undefined,
          label: link ? "Gắn link chạy thật" : "Áp dụng vào hồ sơ",
        };
      });
  if (!demo && linkFix && !checks.some((c) => c.url))
    checks.push({
      title: "Link minh họa",
      tone: "warn",
      badge: "Cần URL",
      label: "Gắn link chạy thật",
      url: true,
      value: linkFix,
    });
  const issues = checks.filter(
    (c) => c.tone === "err" || c.tone === "warn",
  ).length;
  function apply(c: Check) {
    if (!c.value) return;
    if (c.url) {
      link(c.value);
      void run("", text, c.value);
    } else {
      write(c.value);
      void run("", c.value);
    }
  }
  return (
    <div className="judge">
      <JudgeHeader
        competitionId={swap ? "demo-1" : round.competitionId}
        student
        showDrawer={() => open(true)}
      />
      <section id="stuView" className="wrap view-enter">
        <div className="between" style={{ marginBottom: 12, flexWrap: "wrap" }}>
          <div className="row" style={{ gap: 10 }}>
            <h1 style={{ margin: 0, fontSize: 20 }} id="stuPageHeading">
              Rounds &amp; submit
            </h1>
            <Tag tone="ok" id="stuScopeTag">
              Chỉ mình nhóm bạn xem được
            </Tag>
          </div>
          <div className="row" id="stuHeaderActions">
            {swap && (
              <button
                className="btn"
                id="swapCaseBtn"
                disabled={busy}
                onClick={swap}
              >
                {other ? "Về Hackathon" : "Thử sang đề Case"}
              </button>
            )}
            {round.id === "hack-2026" && (
              <button
                className="btn"
                id="crowdModeBtn"
                disabled={busy}
                onClick={() => {
                  toggle(!small);
                  finish(undefined);
                }}
              >
                {small ? "3 đội (< 5 · Ẩn %)" : "12 đội đã thử"}
              </button>
            )}
          </div>
        </div>
        {navigation}
        <div id="stuRoundsPanel">
          <div className="stu-split">
            <div className="stu-left">
              <div className="between">
                <strong style={{ fontSize: 15 }}>Bài nháp của nhóm</strong>
                <Tag tone="brand" id="stuPresetTag">
                  {isCase ? "Case Marketing" : round.categoryType}
                </Tag>
              </div>
              <div className="row" id="stuClarify" style={{ gap: 6 }}>
                {round.quickPicksJson.length ? (
                  round.quickPicksJson.map((q, i) => (
                    <Tag tone="brand" key={i}>
                      {q.label}
                    </Tag>
                  ))
                ) : (
                  <span className="xs dim">Theo thể lệ gốc</span>
                )}
              </div>
              <div>
                <label className="field-label" htmlFor="stuDraft">
                  Tóm tắt giải pháp
                </label>
                <textarea
                  id="stuDraft"
                  rows={5}
                  maxLength={24000}
                  disabled={busy}
                  value={text}
                  onChange={(e) => {
                    write(e.target.value);
                    reset();
                  }}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="stuUrl">
                  Link demo
                </label>
                <input
                  type="text"
                  id="stuUrl"
                  data-example={demo || undefined}
                  className="mono"
                  placeholder={
                    demo ? "https://static-mockup.example.com" : "https://…"
                  }
                  value={url}
                  disabled={busy}
                  onChange={(e) => {
                    link(e.target.value);
                    reset();
                  }}
                />
              </div>
              {round.allowedInputs.includes("github_repo") && (
                <div>
                  <label className="field-label" htmlFor="stuRepo">
                    GitHub / Slide
                  </label>
                  <input
                    type="text"
                    id="stuRepo"
                    data-example={demo || undefined}
                    className="mono"
                    placeholder={
                      demo
                        ? "https://github.com/team-demo/hustly-bot"
                        : "https://github.com/…"
                    }
                    value={repo}
                    disabled={busy}
                    onChange={(e) => {
                      git(e.target.value);
                      reset();
                    }}
                  />
                </div>
              )}
              <button
                className="btn btn-brand"
                style={{ width: "100%" }}
                id="stuCheckBtn"
                disabled={!ready}
                onClick={() => run()}
              >
                {busy ? "Đang soi bài…" : "Soi bài trước giờ nộp"}
              </button>
            </div>
            <div className="stu-right">
              <div
                className="tier1-strip"
                title={
                  demo
                    ? "Mẫu giả lập · Bấm “Soi bài trước giờ nộp” để kiểm tra bản nháp."
                    : undefined
                }
              >
                <div className="between">
                  <div className="row" style={{ gap: 9 }}>
                    <strong style={{ fontSize: 15 }}>
                      Soi bài trước giờ nộp
                    </strong>
                    <Tag
                      id="stuReadyPill"
                      tone={issues >= 2 ? "err" : issues ? "warn" : ""}
                    >
                      {demo
                        ? "Cần chỉnh 3 chỗ"
                        : (result?.verdict ?? "Chưa soi")}
                    </Tag>
                  </div>
                  <button
                    className="btn btn-ghost btn-sm"
                    id="resetChatBtn"
                    disabled={!ready}
                    onClick={() => {
                      show([]);
                      void run();
                    }}
                  >
                    Soi lại
                  </button>
                </div>
                <div className="mini-checks">
                  <Mini
                    id="Probe"
                    label="Link demo"
                    value={
                      demo
                        ? "Ảnh tĩnh"
                        : waiting
                          ? "Chưa soi"
                          : probeLabel(result?.probe)
                    }
                    tone={waiting ? "" : urlOk ? "ok" : "warn"}
                  />
                  <Mini
                    id="Sim"
                    label={
                      locked
                        ? "Cộng đồng (" + (small ? 3 : sim?.count) + " đội < 5)"
                        : "Trùng ý tưởng"
                    }
                    value={
                      locked
                        ? "Ẩn % (< 5 đội)"
                        : demo
                          ? isCase
                            ? "5/12 đội"
                            : "7/12 đội"
                          : sim
                            ? percent + "% · " + sim.count + " đội"
                            : "Chưa soi"
                    }
                    tone={
                      waiting || locked
                        ? ""
                        : percent >= 50
                          ? "err"
                          : percent >= 30
                            ? "warn"
                            : "ok"
                    }
                    percent={percent}
                  />
                  <Mini
                    id="Data"
                    label={isCase ? "Ngân sách" : "Dữ liệu"}
                    tone={
                      waiting
                        ? ""
                        : isCase
                          ? budget
                            ? "ok"
                            : "warn"
                          : risk
                            ? "err"
                            : "ok"
                    }
                    value={
                      waiting
                        ? "Chưa soi"
                        : isCase
                          ? budget
                            ? "Rõ ngân sách"
                            : "Thiếu mức chi"
                          : risk
                            ? "Vướng Drive"
                            : "Opt-in"
                    }
                  />
                </div>
              </div>
              <div className="sub-tabs">
                <div className="sub-tab-list">
                  <button
                    type="button"
                    className={"sub-tab" + (!chat ? " active" : "")}
                    id="tabRubricBtn"
                    onClick={() => view(false)}
                  >
                    <span>Thang điểm</span>
                    <span className="tab-count" id="rubricIssueBadge">
                      {issues
                        ? issues + " cần sửa"
                        : checks.length + " tiêu chí"}
                    </span>
                  </button>
                  <button
                    type="button"
                    className={"sub-tab" + (chat ? " active" : "")}
                    id="tabHistoryBtn"
                    onClick={() => view(true)}
                  >
                    <span>Trao đổi &amp; Lịch sử</span>
                    <span className="tab-count" id="historyCountBadge">
                      {messages.length + (demo ? 1 : 0)}
                    </span>
                  </button>
                </div>
              </div>
              <div
                className={"rubric-panel" + (chat ? " hidden" : "")}
                id="stuRubricPanel"
              >
                {busy ? (
                  <div className="rubric-crit-card" role="status">
                    {pending}
                  </div>
                ) : (
                  checks.map((c, i) => (
                    <div className="rubric-crit-card" key={i}>
                      <div
                        className="row"
                        style={{ gap: 9, flex: 1, minWidth: 0 }}
                      >
                        <Icon tone={c.tone} />
                        <strong style={{ fontSize: 14 }}>{c.title}</strong>
                        <Tag tone={c.tone}>{c.badge}</Tag>
                        {c.message && (
                          <div className="xs muted" style={{ width: "100%" }}>
                            {c.message}
                          </div>
                        )}
                      </div>
                      {c.value && (
                        <button className="btn btn-sm" onClick={() => apply(c)}>
                          {c.label}
                        </button>
                      )}
                    </div>
                  ))
                )}
                {result && (
                  <div className="xs muted">
                    {result.mode === "manual" ? "Thủ công" : "AI"} ·{" "}
                    {result.dataPolicy}
                    {result.repo && " · GitHub " + result.repo.status}
                    <details>
                      <summary>Câu hỏi phản biện</summary>
                      {result.questions.map((q, i) => (
                        <div
                          className="hist-item"
                          key={i}
                          style={{ whiteSpace: "pre-line" }}
                        >
                          {q}
                        </div>
                      ))}
                    </details>
                  </div>
                )}
              </div>
              <div
                className={"history-panel" + (chat ? "" : " hidden")}
                id="stuHistoryPanel"
              >
                <div
                  className="history-feed"
                  id="stuHistoryFeed"
                  role="log"
                  ref={feed}
                >
                  {demo && (
                    <div className="hist-item">
                      Lần soi bài ban đầu · Mẫu giả lập
                    </div>
                  )}
                  {messages.map((m, i) => (
                    <div
                      className={"hist-item" + (m.user ? " user" : "")}
                      key={i}
                    >
                      <div className="between" style={{ marginBottom: 3 }}>
                        <strong style={{ fontSize: 13.5 }}>
                          {m.user ? "Nhóm của bạn" : "Soi lại bài nháp"}
                        </strong>
                      </div>
                      <div
                        className={m.user ? "xs" : "xs muted"}
                        style={{ whiteSpace: "pre-line" }}
                      >
                        {m.body}
                      </div>
                    </div>
                  ))}
                  {busy && <div className="hist-item">{pending}</div>}
                </div>
              </div>
              <form
                className="copilot-compose"
                id="stuChatForm"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (ready && question.trim()) run(question);
                }}
              >
                <div className="row" style={{ flexWrap: "nowrap" }}>
                  <input
                    type="text"
                    id="stuChatInput"
                    aria-label="Hỏi cách sửa"
                    placeholder="Hỏi cách sửa hoặc gõ hướng muốn chỉnh..."
                    value={question}
                    maxLength={2000}
                    required
                    onChange={(e) => ask(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn btn-brand"
                    disabled={!ready}
                  >
                    Gửi
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
      {drawer && (
        <AgentMcpDrawer
          close={() => open(false)}
          text={text}
          url={url}
          round={round}
        />
      )}
    </div>
  );
}
type Tone = "ok" | "warn" | "err" | "blue" | "";
type Check = {
  title: string;
  tone: Tone;
  badge: string;
  label?: string;
  value?: string;
  message?: string;
  url?: boolean;
};
function Icon({ tone }: { tone: Tone }) {
  return (
    <span className={"check-ic ci-" + tone}>
      {tone === "ok" ? "✓" : tone === "warn" ? "!" : tone === "err" ? "✕" : "·"}
    </span>
  );
}
function Mini({
  id,
  label,
  value,
  tone,
  percent,
}: {
  id: string;
  label: string;
  value: string;
  tone: Tone;
  percent?: number;
}) {
  const color =
    tone === "err"
      ? "var(--red)"
      : tone === "warn"
        ? "var(--amber)"
        : tone === "ok"
          ? "var(--green)"
          : "var(--muted)";
  return (
    <div className="mini-check">
      <div className="row" style={{ gap: 6 }}>
        <Icon tone={tone} />
        <span className="xs dim">{label}</span>
      </div>
      <strong
        id={"sum" + id + "Val"}
        className="mono xs"
        style={{ marginTop: 2, color }}
      >
        {value}
      </strong>
      {percent !== undefined && (
        <div className="bar-track">
          <div
            id="sumSimBar"
            className="bar-fill"
            style={{ background: color, width: percent + "%" }}
          />
        </div>
      )}
    </div>
  );
}
type Project = {
  id: string;
  title: string;
  teamName: string;
  summary: string;
  demoUrl: string | null;
  round: { name: string; categoryType: string };
};
export function Library({ competitionId }: Context) {
  const [items, set] = useState<Project[]>(),
    [search, query] = useState(""),
    [item, select] = useState<Project>(),
    [error, notify] = useState("");
  useEffect(() => {
    api<{ items: Project[] }>(
      "judge/submissions?showcase=1&competitionId=" +
        encodeURIComponent(competitionId),
    )
      .then((x) => set(x.items))
      .catch((e) => notify(errorText(e)));
  }, [competitionId]);
  const visible = items?.filter((x) =>
    (x.teamName + x.title + x.summary)
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <section className="judge">
      <div className="between">
        <h2>Bài làm được chia sẻ</h2>
        <input
          type="search"
          aria-label="Tìm dự án"
          placeholder="Tìm dự án hoặc đội thi…"
          value={search}
          onChange={(e) => query(e.target.value)}
        />
      </div>
      {error ||
        (!visible
          ? "Đang tải…"
          : !visible.length
            ? "Chưa có dự án phù hợp."
            : "")}
      <div className="lib-grid">
        {visible?.map((x) => (
          <button key={x.id} className="lib-card" onClick={() => select(x)}>
            <div className="lib-thumb">
              <div className="between">
                <Tag tone="ok">Top N · Đã duyệt</Tag>
                <Tag>{x.round.categoryType}</Tag>
              </div>
              <div className="lib-monogram">{x.title.split(" ")[0]}</div>
              <div style={{ height: 4 }} />
            </div>
            <div className="lib-card-body">
              <h3 className="lib-title">{x.title}</h3>
              <div className="xs muted">{x.teamName}</div>
            </div>
          </button>
        ))}
      </div>
      {item && (
        <Modal title={item.title} close={() => select(undefined)}>
          <strong>
            {item.teamName} · {item.round.name}
          </strong>
          <p>{item.summary}</p>
          {item.demoUrl && (
            <a
              className="btn"
              target="_blank"
              rel="noopener noreferrer"
              href={item.demoUrl}
            >
              Mở demo ↗
            </a>
          )}
        </Modal>
      )}
    </section>
  );
}
