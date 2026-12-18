import { useState } from "react";
import { useCopy } from "../i18n";
import { api, errorText, ProbeCard, type Entry, type Round } from "./common";
import { FallbackNote } from "./FallbackNote";
import type { Probe } from "../webProbe";
export function AgentMcpDrawer({
  round,
  entry: s,
}: {
  round: Round;
  entry: Entry;
}) {
  const t = useCopy(),
    [q, write] = useState(""),
    [busy, wait] = useState(false),
    [chat, add] = useState<string[]>([]),
    [trace, log] = useState<unknown[]>([]),
    [probe, set] = useState<Probe>(),
    [mode, badge] = useState<{
      mode: string;
      provider: string;
      reason?: string;
    }>();
  async function ask(instruction: string, intent = "chat") {
    badge(undefined);
    wait(true);
    write("");
    add((c) => [...c, instruction]);
    try {
      if (intent === "probe") {
        const request = {
          jsonrpc: "2.0",
          id: Date.now(),
          method: "tools/call",
          params: {
            name: "probe_web_prototype",
            arguments: { url: s.demoUrl, roundId: round.id },
          },
        };
        const r = await api<{ result: { structuredContent: Probe } }>(
          "mcp",
          request,
        );
        set(r.result.structuredContent);
        log((x) => [...x, { request, response: r }]);
      } else if (intent === "compare")
        add((c) => [
          ...c,
          s.similarRefsJson
            .map((r) => r.teamName + " · " + r.content)
            .join("\n") || t("Chưa thấy ý tưởng gần", "No close matches"),
        ]);
      else {
        const r = await api<{
          answer: string;
          mode: string;
          provider: string;
          reason?: string;
        }>("judge/recheck", {
          action: "chat",
          intent,
          instruction,
          submissionId: s.id,
          lang: t("vi", "en"),
        });
        add((c) => [...c, r.answer]);
        badge(r);
      }
    } catch (e) {
      add((c) => [...c, errorText(e)]);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="jstack">
      <h3>{t(s.title)}</h3>
      {[
        t("Kiểm tra lại bản chạy thử", "Recheck demo"),
        t("So sánh đội trùng ý", "Compare related teams"),
        t("Gợi ý 3 câu hỏi vấn đáp", "Suggest 3 interview questions"),
        t("Viết lại nhận xét mềm hơn", "Soften feedback"),
      ].map((x, i) => (
        <button
          key={i}
          disabled={busy || (!i && !s.demoUrl)}
          onClick={() =>
            ask(x, ["probe", "compare", "questions", "rewrite"][i])
          }
        >
          {x}
        </button>
      ))}
      <FallbackNote result={mode} />
      <ProbeCard probe={probe} />
      {chat.map((x, i) => (
        <p key={i}>{t(x)}</p>
      ))}
      <form
        className="jrow"
        onSubmit={(e) => {
          e.preventDefault();
          ask(q);
        }}
      >
        <input
          required
          placeholder={t("Hỏi về hồ sơ…", "Ask about the entry…")}
          value={q}
          onChange={(e) => write(e.target.value)}
        />
        <button disabled={busy}>{t("Gửi", "Send")}</button>
      </form>
      <details>
        <summary>
          {t(
            "Chế độ kỹ thuật · Nhật ký công cụ MCP",
            "Technical mode · MCP tool log",
          )}{" "}
          (/api/mcp)
        </summary>
        <pre>
          {JSON.stringify(
            trace,
            (k, v) =>
              typeof v === "string" && v.length > 2000
                ? v.slice(0, 2000) + "…"
                : v,
            2,
          )}
        </pre>
      </details>
    </div>
  );
}
