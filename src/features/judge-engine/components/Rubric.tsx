"use client";
import { useState, useEffect } from "react";
import { api, errorText, type Round } from "./common";
import { useCopy } from "../i18n";
import type { PickList } from "../contracts";
function Notes({
  notes,
  edit,
}: {
  notes: PickList;
  edit: (p: PickList) => void;
}) {
  const t = useCopy();
  return (
    <div className="jstack">
      {notes.map((n, i) => (
        <div className="jrow" key={i}>
          <input
            type="checkbox"
            checked={n.selected}
            onChange={() =>
              edit(
                notes.map((x) =>
                  x === n ? { ...n, selected: !n.selected } : x,
                ),
              )
            }
          />
          <input
            value={t(n.label)}
            onChange={(e) =>
              edit(
                notes.map((x) =>
                  x === n ? { ...n, label: e.target.value } : x,
                ),
              )
            }
          />
          <button
            type="button"
            onClick={() => edit(notes.filter((x) => x !== n))}
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => edit([...notes, { label: "", selected: true }])}
      >
        + {t("Lưu ý", "Note")}
      </button>
    </div>
  );
}
export function RubricEditor({
  round,
  done,
}: {
  round: Round;
  done: (r: Round, changed: boolean) => void;
}) {
  const t = useCopy(),
    [tab, set] = useState(0),
    [rows, edit] = useState(round.rubricJson),
    [notes, update] = useState(round.quickPicksJson),
    [top, n] = useState(round.topN),
    [brief, write] = useState(round.briefText ?? ""),
    [file, attach] = useState<File>(),
    [msg, tell] = useState(""),
    [busy, wait] = useState(false);
  async function save(generate = false) {
    wait(true);
    try {
      const f = new FormData();
      f.set("roundId", round.id);
      f.set("topN", String(top));
      f.set("rubric", JSON.stringify(rows));
      f.set("quickPicks", JSON.stringify(notes));
      if (file) f.set("file", file);
      else if (brief !== (round.briefText ?? "")) f.set("briefText", brief);
      if (generate) {
        f.set("generate", "true");
        f.set("preview", "true");
      }
      const result = await api<{ round: Round; reason?: string }>(
        "judge/rounds",
        f,
      );
      if (!generate)
        done(
          result.round,
          JSON.stringify(round.rubricJson) !== JSON.stringify(rows),
        );
      else {
        update(result.round.quickPicksJson);
        write(result.round.briefText ?? "");

        set(2);
        tell(
          result.reason
            ? t(
                "Đang dùng lưu ý có sẵn của vòng. Bạn có thể chỉnh sửa trước khi lưu.",
                "Using the existing round notes. You can edit them before saving.",
              )
            : "",
        );
      }
    } catch (e) {
      tell(errorText(e));
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="jrow">
        {[
          t("Thang điểm", "Rubric"),
          t("Đề bài", "Brief"),
          t("Lưu ý", "Notes"),
        ].map((x, i) => (
          <button
            key={x}
            className={tab === i ? "selected" : ""}
            onClick={() => set(i)}
          >
            {x}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <label>
            Top N
            <input
              type="number"
              min={1}
              value={top}
              onChange={(e) => n(+e.target.value)}
            />
          </label>
          {rows.map((x, i) => (
            <div key={i} className="jrow">
              <input
                value={t(x.name)}
                onChange={(e) =>
                  edit(
                    rows.map((y) =>
                      y === x ? { ...x, name: e.target.value } : y,
                    ),
                  )
                }
              />
              <input
                type="number"
                min="1"
                max="100"
                value={x.weight}
                onChange={(e) =>
                  edit(
                    rows.map((y) =>
                      y === x ? { ...x, weight: +e.target.value } : y,
                    ),
                  )
                }
              />
              %
              <button
                disabled={rows.length <= 3}
                onClick={() => edit(rows.filter((y) => x !== y))}
              >
                ×
              </button>
            </div>
          ))}
          <button
            disabled={rows.length >= 12}
            onClick={() => edit([...rows, { name: "", weight: 5 }])}
          >
            + {t("Tiêu chí", "Criterion")} ·{" "}
            {rows.reduce((a, x) => a + x.weight, 0)}/100
          </button>
        </>
      )}
      {tab === 1 && (
        <>
          <label>
            {file?.name || round.briefTitle || "PDF · DOCX · TXT"}
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={(e) => attach(e.target.files?.[0])}
            />
          </label>
          <textarea
            rows={10}
            disabled={!!file}
            value={brief}
            onChange={(e) => write(e.target.value)}
          />
          <button disabled={busy} onClick={() => save(true)}>
            {t("Gợi ý từ thể lệ", "Generate notes from rules")}
          </button>
        </>
      )}
      {tab === 2 && <Notes notes={notes} edit={update} />}
      {msg && <p role="alert">{t(msg)}</p>}
      <button className="primary" disabled={busy} onClick={() => save()}>
        {t("Lưu cấu hình", "Save settings")}
      </button>
    </>
  );
}
export function QuickPick({ token }: { token: string }) {
  const t = useCopy(),
    [notes, edit] = useState<PickList>([]),
    [msg, set] = useState("");
  const url = "judge/quick-pick/" + encodeURIComponent(token);
  useEffect(() => {
    api<Round>(url)
      .then((r) => edit(r.quickPicksJson))
      .catch((e) => set(errorText(e)));
  }, [url]);
  return (
    <main className="wrap judge jstack">
      <Notes notes={notes} edit={edit} />
      <button
        onClick={() =>
          api(url, { quickPicks: notes }, "PATCH")
            .then(() => set(t("Đã lưu", "Saved")))
            .catch((e) => set(errorText(e)))
        }
      >
        {t("Lưu", "Save")}
      </button>
      {t(msg)}
    </main>
  );
}
