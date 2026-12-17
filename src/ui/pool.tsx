"use client";
import { T } from "@/ui/i18n";

import { useState, useEffect } from "react";
import { useDemo, Tabs } from "./shell";
import { judge } from "@/features/registry";
import { useSearchParams } from "next/navigation";
import { Modal, send, useForm } from "./fields";
import { skills } from "@/lib/options";
import { Upload } from "./apply";
function Clock({ end }: { end: Date }) {
  const [left, set] = useState(0);
  useEffect(() => {
    const timer = setInterval(
      () => set(Math.max(0, Math.floor((+new Date(end) - Date.now()) / 1000))),
      1000,
    );
    return () => clearInterval(timer);
  }, [end]);
  return (
    <strong>
      {Math.floor(left / 86400)} <T s={"days"} /> {Math.floor(left / 3600) % 24}{" "}
      <T s={"hrs"} /> {Math.floor(left / 60) % 60} <T s={"min"} /> {left % 60}{" "}
      <T s={"sec"} />
    </strong>
  );
}
export default function Pool({
  c,
  teams,
  topics,
  news,
  submissions,
  matches,
}: any) {
  const { user, t: localize } = useDemo();
  const mine = teams.find((t: any) =>
    t.members.some((m: any) => m.userId === user?.id),
  );
  const requestedTab = useSearchParams().get("tab");
  const initialTab =
    requestedTab === "rounds" || requestedTab === "judge-stress-test" ? 1 : 0;
  const [tab, set] = useState(initialTab),
    [modal, open] = useState("");
  const { v, change, run, alert, field, multi } = useForm({
    ...user?.profile,
    ...matches.find((x: any) => x.userId === user?.id)?.info,
    cover: "",
    sort: "Recommended",
    category: "Rules Q&A",
  });
  const [showcaseCount, setShowcaseCount] = useState(0);
  useEffect(() => {
    if (tab !== 1) return;
    const controller = new AbortController();
    fetch(
      "/api/judge/submissions?showcase=1&competitionId=" +
        encodeURIComponent(c.id),
      { signal: controller.signal },
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setShowcaseCount(data?.items?.length ?? 0))
      .catch(() => {});
    return () => controller.abort();
  }, [tab, c.id]);
  const path = "competitions/" + c.id + "/teams";
  const act = (action: string, data: any = {}) =>
    run(async () => {
      if (!user) {
        location.assign("/auth/login?callbackUrl=" + location.pathname);
        return;
      }
      await send(path, { ...data, action });
      location.hash = String(tab);
      location.reload();
    });
  useEffect(() => {
    function syncTab() {
      const hash = location.hash.slice(1);
      // Older library links used #5 before the demo tab was removed.
      set(hash === "5" ? 4 : /^[0-4]$/.test(hash) ? Number(hash) : initialTab);
    }
    syncTab();
    window.addEventListener("hashchange", syncTab);
    return () => window.removeEventListener("hashchange", syncTab);
  }, [initialTab]);
  const filtered = teams
    .filter(
      (t: any) =>
        t.name.toLowerCase().includes(v.search?.toLowerCase() || "") &&
        (!v.registered ||
          v.registered === "All" ||
          !!t.application === (v.registered === "Registered")) &&
        (!v.skill || t.skills.includes(v.skill)) &&
        (!v.size || t.members.length === +v.size) &&
        t.openSpots >= Number(v.min || 0),
    )
    .sort((a: any, b: any) =>
      v.sort === "Name A-Z"
        ? a.name.localeCompare(b.name)
        : v.sort === "Most open spots"
          ? b.openSpots - a.openSpots
          : b.skills.filter((s: string) => v.skills?.includes(s)).length -
            a.skills.filter((s: string) => v.skills?.includes(s)).length,
    );
  const accepting = c.status === "Open" && !c.info.external;
  const [now, tick] = useState(() => Date.now());
  useEffect(() => {
    if (tab !== 1) return;
    tick(Date.now());
    const interval = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [tab]);
  const phase = (r: any) =>
    +new Date(r.deadline) <= now
      ? "Completed"
      : r.start && +new Date(r.start) > now
        ? "Upcoming"
        : "Ongoing";
  const unread = news.filter((n: any) => !n.readers.includes(user?.id)).length;
  const names = [
    "Teams",
    "Rounds & submit",
    "Announcements",
    "Discussion",
    "Thư viện bài làm",
  ];
  const poolTabs = [
    "Tìm đội",
    "Rounds & submit",
    "Thông báo",
    "Thảo luận",
    "Thư viện bài làm",
  ];
  const switchTab = (i: number) => {
    set(i);
    location.hash = String(i);
  };
  const content = (
    <div className={"wrap stack " + (tab === 1 || tab === 4 ? "wide" : "")}>
      <a href={"/c/" + c.id}>
        <T s={"← Event page"} />
      </a>
      <h1>{c.title}</h1>
      {tab !== 1 && <Tabs index={tab} onChange={switchTab} names={names} />}
      {!modal && alert}
      {tab === 0 && (
        <>
          {accepting ? (
            <div className="row flex-wrap">
              <button className="btn" onClick={() => open("match")}>
                <T s={"Team match"} />
              </button>
              {!mine && (
                <button className="btn alt" onClick={() => open("create")}>
                  <T s={"Create team"} />
                </button>
              )}
              {!mine?.application && (!mine || mine.userId === user?.id) && (
                <a href={"/competition/" + c.id + "/apply"} className="btn">
                  <T s={"Register"} />
                </a>
              )}
            </div>
          ) : (
            <p>
              <T
                s={
                  c.info.external
                    ? "Applications are handled on the external site."
                    : "Registration is closed."
                }
              />
            </p>
          )}
          {modal && (
            <Modal close={() => open("")}>
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  act(modal, v);
                }}
              >
                {modal === "match" ? (
                  <>
                    <h2>
                      <T s={"Team match"} />
                    </h2>
                    {field("university", "University*")}
                    {field("domain", "Domain / Major*")}
                    {field("specialization", "Specialization*")}
                    {field("facebook", "Facebook", "url")}
                    {field("instagram", "Instagram", "url")}
                    {field("linkedin", "Socials · LinkedIn", "url")}
                    {multi("skills", "Your skillsets", skills, 5)}
                    {field("sync", "Sync with my profile", "checkbox")}
                  </>
                ) : (
                  <>
                    <h2>
                      <T s={"Create team"} />
                    </h2>
                    {field("name", "Team name*")}
                    {field("slogan", "Team slogan")}
                    {field("spots", "Open spots (0 for solo)", "number", {
                      min: 0,
                      max: (c.info.max || 10) - 1,
                    })}
                  </>
                )}
                {multi("looking", "Skillsets looking for", skills, 3)}
                {alert}
                <button className="btn">
                  <T s={"Save"} />
                </button>
              </form>
            </Modal>
          )}
          <details className="panel">
            <summary>
              <T s={"Looking for teammates ·"} /> {matches.length}
            </summary>
            {matches.map((m: any) => (
              <a
                className="block py-2"
                key={m.userId}
                href={"/user/" + m.userId}
              >
                {m.user.name} · {m.info.university} · {m.info.domain} ·{" "}
                {m.info.specialization} ·{" "}
                {m.info.skills.map(localize).join(", ")} →{" "}
                {m.info.looking.map(localize).join(", ")}
              </a>
            ))}
          </details>
          <div className="pairs">
            {field("search", "Search teams")}
            {field("registered", "Registration", [
              "All",
              "Registered",
              "Not registered",
            ])}
            {field("skill", "Looking for", skills)}
            {field("size", "Team size", "number")}
            {field("min", "Open spots", "number")}
            {field("sort", "Sort", [
              "Recommended",
              "Most open spots",
              "Name A-Z",
            ])}
          </div>
          <h2>
            <T s={"Teams ·"} /> {filtered.length}
          </h2>
          <div className="pairs">
            {filtered.map((t: any) => (
              <section key={t.id} className="panel stack">
                {t.cover && (
                  <img className="h-32 object-cover" alt="" src={t.cover} />
                )}
                <h2>{t.name}</h2>
                {t.slogan}
                {mine?.id === t.id && t.application && (
                  <strong>
                    <T s={t.application.status} /> ·{" "}
                    <T s={t.application.award} />
                  </strong>
                )}
                <p>
                  <T s={t.application ? "Registered" : "Not registered"} /> ·{" "}
                  {t.members.length} <T s={"members ·"} /> {t.openSpots}{" "}
                  <T s={"open spots ·"} /> {t.skills.map(localize).join(", ")}
                </p>
                <details>
                  <summary>
                    <T s={"Get to know"} />
                  </summary>
                  {t.members.map((m: any) => (
                    <a
                      key={m.userId}
                      className="block"
                      href={"/user/" + m.userId}
                    >
                      {m.user.name}
                    </a>
                  ))}
                </details>
                {accepting && !mine && t.openSpots > 0 && (
                  <button
                    className="btn"
                    disabled={!!t.requests.length}
                    onClick={() => act("join", { id: t.id })}
                  >
                    <T
                      s={t.requests.length ? "Requested" : "Request to join"}
                    />
                  </button>
                )}
                {user?.id === t.userId &&
                  !t.application &&
                  t.requests.map((r: any) => (
                    <div className="row" key={r.userId}>
                      <a href={"/user/" + r.userId}>
                        <T s={"Applicant profile"} />
                      </a>
                      {["Accept", "Decline"].map((a) => (
                        <button
                          key={a}
                          className="chip"
                          onClick={() => act(a, { id: r.userId })}
                        >
                          <T s={a} />
                        </button>
                      ))}
                    </div>
                  ))}
              </section>
            ))}
          </div>
        </>
      )}
      {tab === 1 && (
        <ol className="row flex-wrap">
          {c.rounds.map((r: any, i: number) => (
            <li key={r.id}>
              <button
                className={"chip " + (phase(r) === "Ongoing" ? "chosen" : "")}
                onClick={() => document.getElementById(r.id)?.scrollIntoView()}
              >
                {i + 1} · <T s={r.name} /> / <T s={phase(r)} />
              </button>
            </li>
          ))}
        </ol>
      )}
      {tab === 1 &&
        c.rounds.map((r: any, i: number) => {
          const status = phase(r);
          return (
            <section id={r.id} key={r.id} className="panel stack">
              <h2>
                {i + 1} · <T s={r.name} /> · <T s={status} />
              </h2>
              {r.description}
              <p>
                <T s={"Round rules ·"} /> <T s={r.rules} />
              </p>
              {status === "Ongoing" && (
                <>
                  <Clock end={r.deadline} />
                  {mine?.application &&
                    mine.application.status !== "Rejected" && (
                      <>
                        {field(r.id + "link", "Submission link", "url")}
                        <Upload
                          label="Upload PDF, PPTX, DOCX or ZIP"
                          onChange={(x: string) => change(r.id + "file", x)}
                        />
                        {field(r.id + "notes", "Summary", "textarea")}
                        <button
                          className="btn"
                          onClick={() =>
                            act("submit", {
                              roundId: r.id,
                              link: v[r.id + "link"],
                              file: v[r.id + "file"],
                              notes: v[r.id + "notes"],
                            })
                          }
                        >
                          <T s={"Submit revision"} />
                        </button>
                      </>
                    )}
                </>
              )}
              {submissions
                .filter((s: any) => s.roundId === r.id)
                .map((s: any) => (
                  <div key={s.id} className="panel">
                    {new Date(s.createdAt).toISOString()} ·{" "}
                    {s.link && <a href={s.link}>{s.link}</a>}{" "}
                    {s.file && (
                      <a download href={s.file}>
                        <T s={"Download"} />
                      </a>
                    )}
                    <p>{s.notes}</p>
                    <T s={"Score"} /> {s.score ?? "—"} · {s.feedback}{" "}
                    {s.advancing && <T s={"Advancing"} />}
                  </div>
                ))}
            </section>
          );
        })}
      {tab === 2 && (
        <>
          {unread > 0 && (
            <button onClick={() => act("read")}>
              <T s={"Mark all read ·"} /> {unread}
            </button>
          )}
          {!news.length && <T s={"No announcements yet."} />}
          {news.map((n: any) => (
            <section className="panel" key={n.id}>
              <strong>
                {!n.readers.includes(user?.id) && "● Unread · "}
                <T s={n.round} />
              </strong>
              <p>{n.message}</p>
            </section>
          ))}
        </>
      )}
      {tab === 3 && (
        <>
          {field("category", "Category", [
            "Rules Q&A",
            "Find teammates",
            "Tips",
            "Off-topic",
          ])}
          {field("body", "New topic", "textarea")}
          <button
            className="btn"
            onClick={() => act("topic", { body: v.body, category: v.category })}
          >
            <T s={"Post topic"} />
          </button>
          <div className="pairs">
            {field("query", "Search topics")}
            {field("order", "Order", ["Newest", "Popular"])}
          </div>
          {topics
            .filter((t: any) =>
              t.body.toLowerCase().includes(v.query?.toLowerCase() || ""),
            )
            .sort((a: any, b: any) =>
              v.order === "Popular" ? b.votes.length - a.votes.length : 0,
            )
            .map((t: any) => (
              <section className="panel stack" key={t.id}>
                <p>
                  {t.author} · <T s={t.category} />
                </p>
                <h2>{t.body}</h2>
                <button onClick={() => act("vote", { id: t.id })}>
                  <T s={"↑ Upvote ·"} /> {t.votes.length}
                </button>
                {t.replies.map((r: any) => (
                  <p key={r.id}>
                    {r.author} · {r.body}
                  </p>
                ))}
                {field(t.id, "Comment")}
                <button
                  onClick={() => act("reply", { id: t.id, body: v[t.id] })}
                >
                  <T s={"Reply"} />
                </button>
              </section>
            ))}
        </>
      )}
      {tab === 4 && <judge.Tab competitionId={c.id} />}
    </div>
  );
  return (
    <main>
      {tab === 1 && (
        <judge.PreFlight competitionId={c.id}>
          <div className="pool-tabs">
            {poolTabs.map((name, i) => (
              <button
                key={name}
                className={"pool-tab" + (i === tab ? " active" : "")}
                aria-current={i === tab ? "page" : undefined}
                onClick={() => switchTab(i)}
              >
                {name}
                {i === 4 && (
                  <span className="tab-count" id="libCountBadge">
                    {showcaseCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </judge.PreFlight>
      )}
      {content}
    </main>
  );
}
