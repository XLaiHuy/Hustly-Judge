"use client";
import { useState } from "react";
import { Tabs, useDemo } from "./shell";
import { CompetitionCard } from "./competition-card";
function ActivityList({ rows, heading, empty, kind }: any) {
  const { vi, t } = useDemo(),
    [status, set] = useState("All");
  const competitions = kind === "host" || kind === "join";
  const options = competitions
    ? [
        "Open",
        "Upcoming",
        "Ongoing",
        "Completed",
        ...(rows.some((r: any) => r.status === "DRAFT") ? ["DRAFT"] : []),
      ]
    : kind === "projects"
      ? ["Active", "Completed"]
      : ["PENDING", "ACCEPTED", "REJECTED"];
  const shown = rows.filter(
    (r: any) => status === "All" || r.status === status,
  );
  return (
    <section className="stack activity">
      <h2>
        {competitions ? "🏆 " : ""}
        {t(heading)} <small className="chip">{rows.length}</small>
      </h2>
      <div className="row flex-wrap">
        {["All", ...options].map((x) => (
          <button
            key={x}
            className={"chip " + (x === status ? "chosen" : "")}
            onClick={() => set(x)}
          >
            {t(!competitions && x === "Completed" ? "Finished" : x)}
          </button>
        ))}
      </div>
      <p>
        {vi ? "Hiển thị" : "Showing"}{" "}
        {shown.length ? "1 " + (vi ? "đến" : "to") + " " + shown.length : 0}{" "}
        {vi ? "trong số" : "of"} {rows.length} {t("items")}
      </p>
      {shown.map((r: any) =>
        competitions ? (
          <CompetitionCard
            key={r.id}
            item={r}
            href={
              kind === "join"
                ? "/competition/" + r.id + "/pool"
                : r.status === "DRAFT"
                  ? "/create-competition?draft=" + r.id
                  : "/organizer/competitions/" + r.id
            }
          >
            {r.team && (
              <p>
                {r.team} · {t(r.application.status)} {t(r.application.award)}
              </p>
            )}
          </CompetitionCard>
        ) : (
          <a
            className="panel"
            key={r.id}
            href={"/projects/" + (r.role?.projectId || r.id)}
          >
            {r.role ? r.role.project.title + " · " + r.role.title : r.title} ·{" "}
            {t(r.status === "Completed" ? "Finished" : r.status)}
          </a>
        ),
      )}
      {!shown.length && (
        <p className="empty">{rows.length ? t("No results") : t(empty)}</p>
      )}
    </section>
  );
}
export default function Activities({
  joined,
  hosted,
  projects,
  applications,
}: any) {
  const { t, vi } = useDemo(),
    [tab, set] = useState(0);
  return (
    <main className="wrap stack">
      <div>
        <h1>{vi ? "Hoạt động của bạn" : "Your Activities"}</h1>
        <p>{t("All your competitions and projects in one place.")}</p>
      </div>
      <Tabs names={["Competitions", "Projects"]} index={tab} onChange={set} />
      {tab === 0 ? (
        <div key="c" className="stack">
          <ActivityList
            kind="join"
            heading="Competitions You've Joined"
            rows={joined.map((x: any) => ({
              ...x.competition,
              team: x.name,
              application: x.application,
            }))}
            empty="You haven't joined any competitions yet."
          />
          <ActivityList
            kind="host"
            heading="Competitions You've Hosted"
            rows={hosted}
            empty="You haven't hosted any competitions yet."
          />
        </div>
      ) : (
        <div key="p" className="stack">
          <ActivityList
            kind="projects"
            rows={projects}
            heading="Your Projects"
            empty="No projects yet."
          />
          <ActivityList
            kind="applications"
            rows={applications}
            heading="Projects You're Applying To"
            empty="No applications yet."
          />
        </div>
      )}
    </main>
  );
}
