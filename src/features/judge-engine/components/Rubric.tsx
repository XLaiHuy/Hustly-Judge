"use client";
import { useState, useEffect } from "react";
import type { PickList } from "../contracts";
import { api, errorText, Tag, type Round } from "./common";

function Notes({
  items,
  set,
}: {
  items: PickList;
  set: (q: PickList) => void;
}) {
  const [edit, editing] = useState(-1),
    [value, change] = useState("");
  return (
    <>
      <div className="between">
        <strong className="xs muted">LƯU Ý HAY NHẮC THÍ SINH</strong>
        <button
          className="btn btn-ghost"
          onClick={() => set(items.map((x) => ({ ...x, selected: false })))}
        >
          Tạm ẩn hết
        </button>
      </div>
      <div id="modalQpRows" className="stack" style={{ gap: 6 }}>
        {items.map((q, i) => (
          <div className="inline-row" key={i}>
            {i === edit ? (
              <>
                <input
                  type="text"
                  aria-label="Sửa lưu ý"
                  value={value}
                  onChange={(e) => change(e.target.value)}
                  maxLength={160}
                />
                <button
                  className="btn btn-brand btn-sm"
                  disabled={!value.trim()}
                  onClick={() => {
                    set(
                      items.map((x, j) =>
                        i === j ? { ...x, label: value.trim() } : x,
                      ),
                    );
                    editing(-1);
                    change("");
                  }}
                >
                  Lưu
                </button>
                <button
                  onClick={() => {
                    editing(-1);
                    change("");
                  }}
                >
                  Hủy
                </button>
              </>
            ) : (
              <>
                <label
                  className="optin-label"
                  style={{ cursor: "pointer", flex: 1 }}
                >
                  <input
                    type="checkbox"
                    checked={q.selected}
                    onChange={() =>
                      set(
                        items.map((x, j) =>
                          i === j ? { ...x, selected: !x.selected } : x,
                        ),
                      )
                    }
                  />{" "}
                  {q.label}
                </label>
                <button
                  className="btn btn-ghost"
                  style={{ height: 26, padding: "0 8px" }}
                  onClick={() => {
                    editing(i);
                    change(q.label);
                  }}
                >
                  Sửa
                </button>
              </>
            )}
          </div>
        ))}
      </div>
      {edit < 0 && items.length < 12 && (
        <div className="between">
          <input
            type="text"
            aria-label="Lưu ý mới"
            maxLength={160}
            placeholder="Viết thêm lưu ý ngắn…"
            value={value}
            onChange={(e) => change(e.target.value)}
          />
          <button
            className="btn"
            disabled={!value.trim()}
            onClick={() => {
              set([...items, { label: value.trim(), selected: true }]);
              change("");
            }}
          >
            + Thêm
          </button>
        </div>
      )}
    </>
  );
}
export function RubricEditor({
  round,
  saved,
}: {
  round: Round;
  saved: (r: Round) => void;
}) {
  const [rows, set] = useState(round.rubricJson),
    [notes, update] = useState(round.quickPicksJson),
    [msg, notify] = useState(""),
    [busy, wait] = useState(false);
  const sum = rows.reduce((s, c) => s + c.weight, 0);
  async function save(generate = false) {
    wait(true);
    try {
      const result = await api<{ round: Round; mode?: string }>(
        "judge/rounds",
        {
          roundId: round.id,
          rubric: rows,
          quickPicks: generate ? undefined : notes,
          generate,
        },
      );
      if (generate) {
        update(result.round.quickPicksJson);
        notify(
          result.mode === "manual"
            ? "Đã lưu barem · Gợi ý thủ công"
            : "Đã lưu barem · Gợi ý AI",
        );
      } else saved(result.round);
    } catch (e) {
      notify(errorText(e));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="stack">
      <div className="between">
        <span className="xs muted">
          Những lưu ý bật ở đây sẽ hiện ngay bên phần Soi bài của các đội.
        </span>
        <Tag tone={sum === 100 ? "ok" : "err"}>Tổng: {sum}%</Tag>
      </div>
      <div id="modalCritRows" className="stack" style={{ gap: 8 }}>
        {rows.map((c, i) => (
          <div className="row" key={i}>
            <input
              style={{ flex: 2 }}
              type="text"
              aria-label={"Tiêu chí " + (i + 1)}
              value={c.name}
              onChange={(e) =>
                set(
                  rows.map((x, j) =>
                    i === j ? { ...x, name: e.target.value } : x,
                  ),
                )
              }
            />
            <input
              type="number"
              style={{ width: 78 }}
              aria-label={"Trọng số " + (i + 1)}
              min={1}
              max={100}
              value={c.weight || ""}
              onChange={(e) =>
                set(
                  rows.map((x, j) =>
                    i === j ? { ...x, weight: Number(e.target.value) } : x,
                  ),
                )
              }
            />
            <button
              aria-label="Xóa tiêu chí"
              disabled={rows.length <= 3}
              onClick={() => set(rows.filter((_, j) => i !== j))}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <div className="row">
        <button
          className="btn"
          disabled={rows.length >= 12}
          onClick={() => set([...rows, { name: "", weight: 0 }])}
        >
          + Thêm tiêu chí
        </button>
        <button
          className="btn"
          disabled={sum !== 100 || busy}
          onClick={() => save(true)}
        >
          Lưu barem và tạo lại gợi ý
        </button>
      </div>
      <div
        className="stack"
        style={{ borderTop: "1px solid var(--hairline)", paddingTop: 12 }}
      >
        <Notes items={notes} set={update} />
      </div>
      <div className="between">
        <a
          className="xs muted"
          href={"/judge/quick-pick/" + round.quickPickToken}
          target="_blank"
          rel="noreferrer"
        >
          Link Quick-Pick 15s ↗
        </a>
        <button
          className="btn btn-brand"
          disabled={sum !== 100 || busy}
          onClick={() => save()}
        >
          Xong
        </button>
      </div>
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}
export function QuickPick({ token }: { token: string }) {
  const path = "judge/quick-pick/" + encodeURIComponent(token);
  const [items, set] = useState<PickList>(),
    [msg, notify] = useState("");
  useEffect(() => {
    api<Round>(path)
      .then((x) => set(x.quickPicksJson))
      .catch((e) => notify(errorText(e)));
  }, [path]);
  return (
    <main className="wrap judge stack">
      <h1>Lưu ý nhanh (15s)</h1>
      <p>Lưu ý được chọn sẽ hiển thị cho thí sinh.</p>
      {items && (
        <>
          <Notes items={items} set={set} />
          <button
            className="btn btn-brand"
            onClick={() =>
              api(path, { quickPicks: items }, "PATCH")
                .then(() => notify("Đã lưu"))
                .catch((e) => notify(errorText(e)))
            }
          >
            Lưu thay đổi
          </button>
        </>
      )}
      <p role="status">{msg}</p>
    </main>
  );
}
