"use client";
import { useEffect, useState } from "react";
import { BookOpen, CodeXml, ChartNoAxesCombined } from "lucide-react";
import { api, Modal, errorText, BadgeSelect, type Round } from "./common";
import { useCopy } from "../i18n";
type Item = {
  id: string;
  title: string;
  teamName: string;
  badge: string;
  advancing?: boolean;
  redacted: boolean;
  mine: boolean;
  round: Round;
  screenshot?: string;
  demoUrl?: string;
  repoUrl?: string;
  slideOrDriveUrl?: string;
  sample?: boolean;
  summary?: Record<string, string>;
  postEventUpdateJson?: {
    updatedDemoUrl?: string;
    progressNote?: string;
    promotedProjectId?: string;
  };
};
export function Library({
  competitionId,
  round,
  manage,
  update,
}: {
  competitionId: string;
  round?: Round;
  manage?: boolean;
  update?: (r: Round) => void;
}) {
  const t = useCopy(),
    [items, set] = useState<Item[]>([]),
    [id, select] = useState(""),
    [filter, choose] = useState(""),
    [search, query] = useState(""),
    [error, err] = useState(""),
    [rev, reload] = useState(0);
  useEffect(() => {
    let active = true;
    api<{ items: Item[] }>(
      "judge/showcase?competitionId=" +
        competitionId +
        (round ? "&roundId=" + round.id : ""),
    )
      .then((x) => {
        if (active) set(x.items);
      })
      .catch((e) => err(errorText(e)));
    return () => {
      active = false;
    };
  }, [competitionId, round, rev]);
  const current = items.find((s) => s.id === id),
    post = current?.postEventUpdateJson;
  const visible = items.filter(
    (s) =>
      (!filter || s.badge === filter) &&
      (s.teamName + " " + t(s.title))
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const label = (s: Item) =>
    s.badge === "top_n" ? "Top " + s.round.topN : t(s.badge);
  async function change(data: object, method = "PATCH", path = "showcase") {
    try {
      err("");
      const payload =
        "showcasePublished" in data ? data : { submissionId: id, ...data };
      await api("judge/" + path, payload, method);
      if (path === "consent") select("");
      if (round && "showcasePublished" in data)
        update?.({ ...round, showcasePublished: !!data.showcasePublished });
      reload((v) => v + 1);
    } catch (e) {
      err(errorText(e));
    }
  }
  return (
    <section className="judge jstack">
      <div className="jrow">
        {manage && round && (
          <button
            onClick={() =>
              change({
                roundId: round.id,
                showcasePublished: !round.showcasePublished,
              })
            }
          >
            {round.showcasePublished
              ? t("Đã công bố · Ẩn chi tiết", "Published · Hide details")
              : t(
                  "Đang thi · Công bố hồ sơ 4 mục",
                  "In progress · Publish summaries",
                )}
          </button>
        )}
        <input
          type="search"
          placeholder={t("Tìm bài hoặc tên đội", "Search projects or teams")}
          value={search}
          onChange={(e) => query(e.target.value)}
        />
        <select
          aria-label={t("Lọc nhãn", "Filter badge")}
          value={filter}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">{t("Tất cả nhãn", "All badges")}</option>
          {["top_n", "highlight", "reference", "winner", "runner_up"].map(
            (k) => (
              <option key={k} value={k}>
                {k === "top_n" ? "Top N" : t(k)}
              </option>
            ),
          )}
        </select>
      </div>
      {!visible.length && (
        <p>{t("Chưa có bài phù hợp.", "No matching entries.")}</p>
      )}
      {!current && error && <p role="alert">{t(error)}</p>}
      <div className="library">
        {visible.map((s) => {
          const solution = s.summary?.solution ?? "";
          const Icon =
            s.round.categoryType === "Hackathon"
              ? CodeXml
              : s.round.categoryType === "Case Competition"
                ? ChartNoAxesCombined
                : BookOpen;
          return (
            <button className="libitem" key={s.id} onClick={() => select(s.id)}>
              {s.screenshot ? (
                <img alt={t(s.title)} src={s.screenshot} />
              ) : (
                <div className={"art " + (Icon === CodeXml ? "code" : "")}>
                  <Icon size={56} />
                </div>
              )}
              <small>
                {label(s)} · {t(s.round.categoryType)}
              </small>
              <strong>{t(s.title)}</strong>
              <span>{s.teamName}</span>
              {solution && (
                <span className="teaser">
                  {solution.length > 110
                    ? solution.slice(0, 109).replace(/\s+\S*$/, "") + "…"
                    : solution}
                </span>
              )}
              <small className="accent">
                {s.redacted
                  ? t("Đang thi", "In progress")
                  : s.demoUrl
                    ? t("Có bản chạy thử", "Live demo")
                    : s.slideOrDriveUrl
                      ? t("Có Slide/Tài liệu", "Slides available")
                      : ""}
              </small>
            </button>
          );
        })}
      </div>
      {current && (
        <Modal title={t(current.title)} close={() => select("")}>
          <b>
            {current.teamName} · {label(current)}
          </b>
          {manage && (
            <BadgeSelect
              n={current.round.topN}
              advancing={current.advancing === true}
              value={current.badge}
              onChange={(v) =>
                v !== "none"
                  ? change({ showcaseBadge: v })
                  : change({ showcaseBadge: v }, "POST", "consent")
              }
            />
          )}
          {current.redacted ? (
            <p>
              {t(
                "Đang thi · Chi tiết sẽ mở sau khi BTC công bố.",
                "In progress · Details will be available after publication.",
              )}
            </p>
          ) : (
            <>
              <div className="jrow project-links">
                {current.demoUrl && (
                  <a
                    className="primary"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={current.demoUrl}
                  >
                    {t("Mở bản chạy thử", "Open demo")} ↗
                  </a>
                )}
                {current.repoUrl && (
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href={current.repoUrl}
                  >
                    {t("Xem mã nguồn GitHub", "View GitHub source")} ↗
                  </a>
                )}
                {current.slideOrDriveUrl && (
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href={current.slideOrDriveUrl}
                  >
                    {t("Xem Slide / Tài liệu", "View slides / documents")} ↗
                  </a>
                )}
              </div>
              {current.sample && (
                <small>
                  {t(
                    "Bài mẫu với số liệu mô phỏng. Liên kết ngoài dùng để minh họa.",
                    "Sample entry with simulated results. External links are illustrative.",
                  )}
                </small>
              )}
              {["problem", "solution", "judgeHighlight", "takeaway"].map(
                (k, i) => (
                  <div key={k} className="project-section">
                    <strong>
                      {i + 1}.{" "}
                      {
                        [
                          t("Bài toán & Insight", "Problem & insight"),
                          t(
                            "Giải pháp & Điểm khác biệt",
                            "Solution & differentiation",
                          ),
                          t("Điểm giám khảo đánh giá cao", "Judge highlight"),
                          t(
                            "Bài học tham khảo mùa sau",
                            "Takeaway for next season",
                          ),
                        ][i]
                      }
                    </strong>
                    <p>{t(current.summary?.[k] ?? "")}</p>
                  </div>
                ),
              )}
              {post && (
                <p>
                  {post.progressNote}{" "}
                  {post.updatedDemoUrl && (
                    <a href={post.updatedDemoUrl}>
                      {t("Bản chạy thử mới", "Updated demo")} ↗
                    </a>
                  )}
                </p>
              )}
              {current.mine && current.round.showcasePublished && (
                <>
                  <form
                    className="jstack"
                    onSubmit={(e) => {
                      e.preventDefault();
                      change(Object.fromEntries(new FormData(e.currentTarget)));
                    }}
                  >
                    <textarea
                      required
                      name="progressNote"
                      placeholder={t("Tiến độ sau giải", "Post-event progress")}
                      defaultValue={post?.progressNote}
                    />
                    <input
                      type="url"
                      name="updatedDemoUrl"
                      placeholder="https://"
                      defaultValue={post?.updatedDemoUrl}
                    />
                    <button>
                      {t(
                        "Cập nhật dự án (Sau giải)",
                        "Update project (after event)",
                      )}
                    </button>
                  </form>
                  {post?.promotedProjectId ? (
                    <a href={"/projects/" + post.promotedProjectId}>
                      {t("Mở dự án", "Open project")} ↗
                    </a>
                  ) : (
                    <button
                      className="primary"
                      onClick={() => change({}, "POST")}
                    >
                      {t("Đưa sang Dự án Hustly", "Promote to Hustly Projects")}
                    </button>
                  )}
                </>
              )}
              {current.mine && (
                <button
                  onClick={() =>
                    change({ action: "revoke" }, "PATCH", "consent")
                  }
                >
                  {t("Thu hồi công khai", "Revoke publication")}
                </button>
              )}
            </>
          )}
          {error && <p role="alert">{t(error)}</p>}
        </Modal>
      )}
    </section>
  );
}
