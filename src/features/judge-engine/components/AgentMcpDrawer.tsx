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
    [checks, addCheck] = useState<
      Pick<Probe, "httpStatus" | "interactiveCount" | "isStaticShell">[]
    >([]),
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
        const { httpStatus, interactiveCount, isStaticShell } =
          r.result.structuredContent;
        addCheck((prev) => [
          ...prev,
          { httpStatus, interactiveCount, isStaticShell },
        ]);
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
      {checks.length > 0 && (
        <details>
          <summary>
            {t("Lịch sử kiểm tra bản chạy thử", "Demo check history")} ·{" "}
            {checks.length}
          </summary>
          <ol>
            {checks.map((c, i) => (
              <li key={i}>
                {!c.httpStatus || c.httpStatus >= 400
                  ? t("Không truy cập được", "Demo unavailable")
                  : c.isStaticShell
                    ? t("Bản xem trước tĩnh", "Static preview")
                    : c.interactiveCount + " " + t("thao tác", "controls")}
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
