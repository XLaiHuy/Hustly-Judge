import { useCopy } from "../i18n";
import { useEffect, useState } from "react";
import { api, errorText, type Round } from "./common";
export function Upload({
  round,
  done,
}: {
  round: Round;
  done: (id: string, mode: string) => void;
}) {
  const t = useCopy();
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
            notify(
              t("Đang đối chiếu ", "Reviewing ") + (i + 1) + "/" + files.length,
            );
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
        {t("Tên đội", "Team name")}
        <input
          required={!batch}
          disabled={batch}
          name="teamName"
          maxLength={160}
        />
      </label>
      <label>
        {t("Tên bài thi", "Entry title")}
        <input
          required={!batch}
          disabled={batch}
          name="title"
          maxLength={160}
        />
      </label>
      <label>
        PDF, DOCX, TXT · {t("Tối đa 8 MB mỗi tệp", "Up to 8 MB per file")}
        <input
          type="file"
          multiple
          name="file"
          accept=".pdf,.docx,.txt"
          onChange={(e) => setBatch((e.target.files?.length ?? 0) > 1)}
        />
      </label>
      <div className="xs muted">
        {t(
          "Khi chọn nhiều tệp, tên tệp sẽ dùng làm tên đội và bài thi.",
          "For batch uploads, file names become team and entry names.",
        )}
      </div>
      <label>
        {t("Hoặc dán văn bản", "Or paste text")}
        <textarea rows={5} name="text" />
      </label>
      <label>
        {t("Link demo", "Demo URL")}
        <input type="url" name="demoUrl" placeholder="https://…" />
      </label>

      {round.allowedInputs.includes("github_repo") && (
        <label>
          GitHub
          <input type="url" name="repoUrl" />
        </label>
      )}
      <label>
        Slide / Drive
        <input type="url" name="slideOrDriveUrl" />
      </label>
      <button className="primary" disabled={busy}>
        {t("Nhập bài", "Import")}
      </button>
      {t(msg)}
    </form>
  );
}
type Stat = {
  criterionName: string;
  issueSummary: string;
  affectedCount: number;
  totalChecked: number;
};
export function Heatmap({ round, manage }: { round: Round; manage: boolean }) {
  const t = useCopy(),
    [stats, set] = useState<Stat[]>([]),
    [msg, tell] = useState(""),
    [text, edit] = useState(""),
    [id, draft] = useState(""),
    [scope, select] = useState("all_teams");
  const roundId = round.id;
  useEffect(() => {
    api<{ stats: Stat[] }>("judge/heatmap?roundId=" + roundId)
      .then((r) => set(r.stats))
      .catch((e) => tell(errorText(e)));
  }, [roundId]);
  return (
    <>
      {!stats.length && (
        <p>
          {t(
            "Chưa có lỗi chung của ít nhất 5 đội.",
            "No issue shared by at least 5 teams.",
          )}
        </p>
      )}
      {stats.map((s, i) => (
        <p key={i}>
          {t(s.criterionName)} · {s.affectedCount}/{s.totalChecked} ·{" "}
          {t(s.issueSummary)}
        </p>
      ))}
      {manage && stats.length > 0 && (
        <>
          {!id ? (
            <button
              onClick={() =>
                api<{ id: string; message: string }>("judge/heatmap", {
                  roundId,
                })
                  .then((a) => {
                    draft(a.id);
                    edit(a.message);
                  })
                  .catch((e) => tell(errorText(e)))
              }
            >
              {t("Soạn thông báo", "Draft announcement")}
            </button>
          ) : (
            <>
              <textarea value={text} onChange={(e) => edit(e.target.value)} />
              <select value={scope} onChange={(e) => select(e.target.value)}>
                {[
                  "all_teams",
                  "approved_teams",
                  "advancing_teams",
                  "round_submitters",
                ].map((x) => (
                  <option key={x} value={x}>
                    {t(x)}
                    {x === "round_submitters" ? " · " + t(round.name) : ""}
                  </option>
                ))}
              </select>
              <button
                onClick={() =>
                  api<{ recipientCount: number }>("judge/heatmap", {
                    roundId,
                    publishId: id,
                    message: text,
                    audienceScope: scope,
                    targetRoundId: round.competitionRoundId,
                  })
                    .then((a) => {
                      draft("");
                      tell(a.recipientCount + " " + t("recipients"));
                    })
                    .catch((e) => tell(errorText(e)))
                }
              >
                {t("Gửi thông báo", "Send announcement")}
              </button>
            </>
          )}
        </>
      )}
      {t(msg)}
    </>
  );
}
