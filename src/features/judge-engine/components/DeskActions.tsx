import { useEffect, useState } from "react";
import { api, Tag, errorText, type Round } from "./common";
export function Upload({
  round,
  done,
}: {
  round: Round;
  done: (id: string, mode: string) => void;
}) {
  const [busy, wait] = useState(false),
    [batch, setBatch] = useState(false),
    [msg, notify] = useState("");
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const files = data.getAll("file");
        data.set("roundId", round.id);
        wait(true);
        try {
          let last;
          for (const [i, file] of files.entries()) {
            data.set("file", file);
            if (files.length > 1 && file instanceof File) {
              data.set("title", file.name);
              data.set("teamName", file.name.replace(/\.[^.]+$/, ""));
            }
            notify("Đang đối chiếu " + (i + 1) + "/" + files.length);
            last = await api<{ submission: { id: string }; mode: string }>(
              "judge/submissions",
              data,
            );
          }
          if (last) done(last.submission.id, last.mode);
        } catch (err) {
          notify(errorText(err));
        } finally {
          wait(false);
        }
      }}
    >
      <label>
        Tên đội
        <input
          required={!batch}
          disabled={batch}
          name="teamName"
          maxLength={160}
        />
      </label>
      <label>
        Tên bài thi
        <input
          required={!batch}
          disabled={batch}
          name="title"
          maxLength={160}
        />
      </label>
      <label>
        PDF, DOCX, TXT · Tối đa 8 MB mỗi tệp
        <input
          type="file"
          multiple
          name="file"
          accept=".pdf,.docx,.txt"
          onChange={(e) => setBatch((e.target.files?.length ?? 0) > 1)}
        />
      </label>
      <div className="xs muted">
        Khi chọn nhiều tệp, tên tệp sẽ dùng làm tên đội và bài thi.
      </div>
      <label>
        Hoặc dán văn bản
        <textarea rows={5} name="text" />
      </label>
      <label>
        Link demo
        <input type="url" name="demoUrl" placeholder="https://…" />
      </label>
      {round.allowedInputs.includes("github_repo") && (
        <label>
          GitHub công khai
          <input type="url" name="repoUrl" placeholder="https://github.com/…" />
        </label>
      )}
      <span role="status">{msg}</span>
      <button className="btn btn-brand" disabled={busy}>
        Nạp bài và đối chiếu
      </button>
    </form>
  );
}
type Stat = {
  criterionName: string;
  issueSummary: string;
  affectedCount: number;
  totalChecked: number;
};
export function Heatmap({ roundId }: { roundId: string }) {
  const [rows, set] = useState<Stat[]>(),
    [msg, notify] = useState(""),
    [draft, save] = useState<{ id: string; message: string }>(),
    [busy, wait] = useState(false);
  useEffect(() => {
    api<{ stats: Stat[] }>("judge/heatmap?roundId=" + roundId)
      .then((v) => set(v.stats))
      .catch((e) => notify(errorText(e)));
  }, [roundId]);
  return (
    <div className="stack">
      {rows?.map((s) => {
        const pct = Math.round((100 * s.affectedCount) / s.totalChecked);
        return (
          <div key={s.criterionName} className="log-box">
            <div>
              <strong className="xs">{s.criterionName}</strong>
              <div className="xs muted">{s.issueSummary}</div>
            </div>
            <Tag tone={pct > 50 ? "err" : "warn"}>
              {pct}% · {s.affectedCount}/{s.totalChecked} đội
            </Tag>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{
                  width: pct + "%",
                  background: pct > 50 ? "var(--red)" : "var(--amber)",
                }}
              />
            </div>
          </div>
        );
      })}
      {rows && !rows.length && "Cần ít nhất 5 đội độc lập để mở thống kê."}
      {draft && <p>{draft.message}</p>}
      {msg && <span role="status">{msg}</span>}
      {!!rows?.length && (
        <button
          className="btn btn-brand"
          id="draftAnnBtn"
          disabled={busy || msg === "Đã đăng lên Pool"}
          onClick={async () => {
            wait(true);
            try {
              const a = await api<{ id: string; message: string }>(
                "judge/heatmap",
                { roundId, publishId: draft?.id },
              );
              notify(
                draft ? "Đã đăng lên Pool" : "Đã lưu nháp, chỉ BTC xem được",
              );
              save(a);
            } catch (e) {
              notify(errorText(e));
            } finally {
              wait(false);
            }
          }}
        >
          {draft ? "Đăng lên Pool" : "Soạn nhắc chung ra /pool"}
        </button>
      )}
    </div>
  );
}
