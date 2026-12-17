"use client";
import { useState } from "react";
import { api, Modal, probeLabel, errorText, type Round } from "./common";
import type { Probe } from "../webProbe";
type ToolResult = Probe & {
  chunksByCriterion?: {
    chunkKey: string | null;
    name: string;
    snippetText: string | null;
  }[];
  missingCriteria?: string[];
  verdict?: string;
  lines?: string[];
};
type Step = { name: string; status: string; json?: string };
export function AgentMcpDrawer({
  close,
  text,
  url,
  round,
  apply,
  jump,
}: {
  close: () => void;
  text: string;
  url?: string | null;
  round: Round;
  apply?: (s: string) => void;
  jump?: (key: string) => void;
}) {
  const [wide, expand] = useState(false),
    [cmd, set] = useState(""),
    [steps, show] = useState<Step[]>([]),
    [busy, wait] = useState(false),
    [note, write] = useState(""),
    [key, cite] = useState(""),
    [error, notify] = useState("");
  async function run(command: string) {
    const [action, link] = command.trim().split(/\s+/);
    const trace: Step[] = [];
    async function call(name: string, args?: object) {
      const request = {
        jsonrpc: "2.0",
        id: trace.length + 1,
        method: args ? "tools/call" : "tools/list",
        params: args ? { name, arguments: args } : {},
      };
      trace.push({ name, status: "Đang chạy…" });
      show([...trace]);
      const response = await api<{
        error?: { message: string };
        result: { structuredContent?: ToolResult; isError?: boolean };
      }>("mcp", request);
      if (response.error || response.result.isError)
        throw Error(response.error?.message ?? "Công cụ không khả dụng");
      const data = response.result.structuredContent;
      const status = data?.missingCriteria
        ? "Thiếu " + data.missingCriteria.length + " tiêu chí"
        : data?.verdict
          ? data.verdict + (data.mode === "manual" ? " · Thủ công" : " · AI")
          : data
            ? probeLabel(data)
            : "Đã tải danh sách";
      trace[trace.length - 1] = {
        name,
        status,
        json: JSON.stringify(
          { request, response },
          (_, v) =>
            typeof v === "string" && v.length > 3000
              ? v.slice(0, 3000) + "…"
              : v,
          2,
        ),
      };
      show([...trace]);
      return data;
    }
    wait(true);
    write("");
    notify("");
    cite("");
    try {
      if (action === "/mcp") {
        await call("tools/list");
        return;
      }
      if (action === "/probe") {
        if (!link && !url) throw Error("Nhập /probe và một URL công khai.");
        await call("probe_web_prototype", { url: link || url });
        return;
      }
      if (action !== "/feedback")
        throw Error("Dùng /probe, /feedback hoặc /mcp.");
      const evidence = await call("extract_rubric_evidence", {
        textOrPdfBase64: text,
        rubric: round.rubricJson,
      });
      const quote = evidence?.chunksByCriterion?.find((x) => x.chunkKey);
      if (quote?.chunkKey) cite(quote.chunkKey);
      const probe = url ? await call("probe_web_prototype", { url }) : null;
      const advice = await call("stress_test_draft", {
        roundId: round.id,
        draftText: text.slice(0, 24000),
      });
      write(
        [
          quote
            ? "Dẫn chứng " +
              quote.name +
              " (“" +
              quote.snippetText?.slice(0, 100) +
              "”)."
            : "",
          evidence?.missingCriteria?.length
            ? "Cần bổ sung " + evidence.missingCriteria.join(", ") + "."
            : "",
          probe ? probeLabel(probe) : "",
          advice?.lines
            ?.filter((line) => !probe || !line.startsWith("Prototype ·"))
            .join("\n"),
        ]
          .filter(Boolean)
          .join("\n"),
      );
    } catch (e) {
      notify(errorText(e));
      show(trace.map((s) => (s.json ? s : { ...s, status: "Lỗi" })));
    } finally {
      wait(false);
    }
  }
  return (
    <Modal
      title="Nhật ký quét & MCP"
      subtitle={
        apply
          ? "Bàn chấm BTC · Kiểm tra link & trích dẫn"
          : "Thí sinh · Nhật ký soi bài"
      }
      drawer={"drawer" + (wide ? " wide" : "")}
      close={close}
      tools={
        <button
          className="btn btn-ghost btn-sm"
          id="drawerWideBtn"
          onClick={() => expand(!wide)}
        >
          {wide ? "Thu gọn" : "Mở rộng"}
        </button>
      }
    >
      <div className="drawer-body" id="drawerBody">
        <div className="log-box" style={{ gap: 8 }}>
          <div className="xs muted">
            Chạy quét nhanh cho bài đang mở để lấy trích dẫn và thử bấm link
            demo:
          </div>
          <div className="row">
            <button
              disabled={busy}
              className="btn btn-brand"
              onClick={() => run("/feedback")}
            >
              Quét bài đang mở
            </button>
            <button disabled={busy} className="btn" onClick={() => run("/mcp")}>
              Xem JSON /api/mcp
            </button>
          </div>
        </div>
        {steps.map((s, i) => (
          <div key={i} className="log-box" style={{ gap: 4 }}>
            <div className="step-row">
              <span>
                {i + 1}. {s.name}
              </span>
              <span className="muted">{s.status}</span>
            </div>
            {s.json && (
              <details open={s.name === "tools/list"}>
                <summary className="xs">POST /api/mcp</summary>
                <pre className="json">{s.json}</pre>
              </details>
            )}
          </div>
        ))}
        {note && (
          <div className="log-box" style={{ gap: 8 }}>
            <strong className="xs">Đề xuất điền nhận xét</strong>
            <div className="xs muted" style={{ whiteSpace: "pre-line" }}>
              {note}
            </div>
            <div className="row">
              {apply && (
                <button
                  className="btn btn-brand"
                  onClick={() => {
                    apply(note);
                    close();
                  }}
                >
                  Điền vào ô nhận xét
                </button>
              )}
              {jump && key && (
                <button
                  className="btn"
                  onClick={() => {
                    close();
                    jump(key);
                  }}
                >
                  Nhảy tới dẫn chứng
                </button>
              )}
            </div>
          </div>
        )}
        {error && <span role="alert">{error}</span>}
      </div>
      <form
        className="drawer-foot"
        id="drawerForm"
        onSubmit={(e) => {
          e.preventDefault();
          run(cmd);
          set("");
        }}
      >
        <div className="row" style={{ gap: 5 }}>
          {["/probe", "/feedback", "/mcp"].map((s) => (
            <button
              type="button"
              disabled={busy}
              className="btn btn-sm mono"
              onClick={() => run(s)}
              key={s}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="row" style={{ flexWrap: "nowrap" }}>
          <input
            type="text"
            id="drawerInput"
            value={cmd}
            aria-label="Lệnh MCP"
            placeholder="Gõ /probe, /feedback hoặc /mcp..."
            onChange={(e) => set(e.target.value)}
          />
          <button type="submit" className="btn btn-brand" disabled={busy}>
            Chạy
          </button>
        </div>
      </form>
    </Modal>
  );
}
