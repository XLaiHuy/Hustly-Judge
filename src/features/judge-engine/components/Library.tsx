"use client";
import { useEffect, useState } from "react";
import { ProjectCoverArt } from "./ProjectCoverArt";
import { api, Modal, errorText, BadgeSelect, type Round } from "./common";
import { sectionText } from "../caseStudy";
import { SummarySections, type Profile } from "./SummarySections";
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
  summary?: Profile;
  postEventUpdateJson?: {
    updatedDemoUrl?: string;
    progressNote?: string;
    promotedProjectId?: string;
  };
};
const featuredBadges = ["winner", "runner_up", "top_n", "highlight"];
function entryTitle(s: Item, t: ReturnType<typeof useCopy>) {
  return s.redacted
    ? t(s.title)
    : t(s.title, s.summary?.en?.title ?? t(s.title));
}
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
    [entries, set] = useState<Item[]>(),
    [id, select] = useState(""),
    [filter, choose] = useState(""),
    [search, query] = useState(""),
    [error, err] = useState(""),
    [rev, reload] = useState(0),
    [intro, setIntro] = useState(true);
  const roundId = round?.id;
  useEffect(() => {
    let active = true;
    api<{ items: Item[] }>(
      "judge/showcase?competitionId=" +
        competitionId +
        (roundId ? "&roundId=" + roundId : ""),
    )
      .then((x) => {
        if (active) set(x.items);
      })
      .catch((e) => {
        if (active) err(errorText(e));
      });
    return () => {
      active = false;
    };
  }, [competitionId, roundId, rev]);
  const items = entries ?? [];
  const current = items.find((s) => s.id === id),
    post = current?.redacted ? undefined : current?.postEventUpdateJson;
  const visible = items.filter(
    (s) =>
      (!filter || s.badge === filter) &&
      (s.teamName + " " + entryTitle(s, t))
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const featured = featuredBadges.flatMap((badge) =>
    visible.filter((s) => s.badge === badge),
  );
  const others = visible.filter((s) => !featuredBadges.includes(s.badge));
  const lead = featured.length ? [...featured, ...others].slice(0, 3) : [];
  const rest = visible.filter((s) => !lead.includes(s));
  const label = (s: Item) =>
    s.badge === "top_n" ? "Top " + s.round.topN : t(s.badge);
  function card(s: Item) {
    const solution =
      !s.redacted && s.summary
        ? t(
            sectionText(s.summary.solution),
            sectionText(s.summary.en?.solution ?? s.summary.solution),
          )
        : "";
    return (
      <button
        className="libitem"
        key={s.id}
        onClick={(e) => {
          e.currentTarget.focus({ preventScroll: true });
          select(s.id);
        }}
      >
        <span className="cover-art">
          {!s.redacted && s.screenshot ? (
            <img alt="" src={s.screenshot} />
          ) : (
            <ProjectCoverArt item={s} />
          )}
        </span>
        <small className="entry-badge">
          {label(s)} · {t(s.round.categoryType)}
        </small>
        <strong>{entryTitle(s, t)}</strong>
        <span className="team-name">{s.teamName}</span>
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
                ? t("Có tài liệu", "Slides available")
                : s.repoUrl
                  ? t("Có mã nguồn", "Source available")
                  : t("Xem chi tiết", "View details")}
        </small>
      </button>
    );
  }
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
    <section className="judge jstack project-library">
      <div className="library-intro">
        <img src="/judge-art/library-banner.jpg" alt="" />
        <div>
          <h2>{t("Thư viện bài làm", "Project library")}</h2>
          <p>
            {t(
              "Khám phá cách các đội đặt vấn đề, thử nghiệm và hoàn thiện giải pháp.",
              "See how teams defined the problem, tested their ideas and refined their work.",
            )}
          </p>
        </div>
      </div>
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
                  "Đang thi · Công bố hồ sơ tham khảo",
                  "In progress · Publish case studies",
                )}
          </button>
        )}
        <input
          type="search"
          placeholder={t("Tìm bài hoặc đội", "Find a project")}
          value={search}
          aria-label={t("Tìm bài hoặc tên đội", "Search projects or teams")}
          onChange={(e) => {
            setIntro(false);
            query(e.target.value);
          }}
        />
        <select
          aria-label={t("Lọc nhãn", "Filter badge")}
          value={filter}
          onChange={(e) => {
            setIntro(false);
            choose(e.target.value);
          }}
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
      {entries && !visible.length && (
        <p>{t("Chưa có bài phù hợp.", "No matching entries.")}</p>
      )}
      {!current && error && <p role="alert">{t(error)}</p>}
      <div
        className={"gallery" + (intro ? " entering" : "")}
        onAnimationEnd={(event) => {
          if (
            event.animationName === "cover-enter" &&
            event.target ===
              event.currentTarget.querySelector(
                ".libitem:nth-child(" + Math.min(3, visible.length) + ")",
              )
          )
            setIntro(false);
        }}
      >
        {lead.length > 0 && <div className="showcase">{lead.map(card)}</div>}
        {rest.length > 0 && <div className="library">{rest.map(card)}</div>}
      </div>
      {current && (
        <Modal title={entryTitle(current, t)} close={() => select("")}>
          <div className="study-actions jrow">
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
          </div>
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
              <SummarySections
                summary={current.summary}
                screenshot={current.screenshot}
              />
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
