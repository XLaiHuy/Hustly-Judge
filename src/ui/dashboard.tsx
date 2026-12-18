"use client";
import { T } from "@/ui/i18n";

import { useState, useEffect } from "react";
import { Tabs } from "./shell";
import { judge } from "@/features/registry";
import { useForm, send } from "./fields";
function csv(rows: any[]) {
  const data = [
    ["Team", "Members", "Status", "Responses"],
    ...rows.map((t) => [
      t.name,
      t.members.map((x: any) => x.user.name).join(", "),
      t.application.status,
      JSON.stringify(t.application.responses),
    ]),
  ];
  const url = URL.createObjectURL(
    new Blob(
      [
        "\ufeff" +
          data
            .map((row) =>
              row
                .map(
                  (x: string) =>
                    '"' +
                    x.replace(/^[=+@-]/, "'$&").replaceAll('"', '""') +
                    '"',
                )
                .join(","),
            )
            .join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "applicants.csv";
  a.click();
  URL.revokeObjectURL(url);
}
export default function Dashboard({ c, role }: any) {
  const [tab, set] = useState(0),
    { v, field, run, alert } = useForm({ round: "All", role: "VIEWER" });
  useEffect(() => set(Number(location.hash.slice(1)) || 0), []);
  const admin = ["OWNER", "ADMIN"].includes(role);
  function act(action: string, data: any) {
    run(async () => {
      await send("competitions/" + c.id + "/manage", { action, ...data });
      location.hash = String(tab);
      location.reload();
    });
  }
  const rows = c.teams.filter((t: any) => t.application);
  const entries = rows.flatMap((team: any) =>
    team.submissions
      .filter(
        (s: any, i: number, all: any[]) =>
          all.findIndex((x) => x.roundId === s.roundId) === i,
      )
      .map((s: any) => ({
        ...s,
        team,
        round: c.rounds.find((r: any) => r.id === s.roundId)?.name,
      })),
  );
  const counts: Record<string, number> = {};
  for (const t of rows)
    for (const k of [
      t.application.status,
      new Date(t.application.createdAt).toISOString().slice(0, 10),
    ])
      counts[k] = (counts[k] || 0) + 1;
  return (
    <main className="wrap stack">
      <a href="/organizer">
        <T s={"← Dashboard"} />
      </a>
      <h1>{c.title}</h1>
      <div className="row">
        {role === "OWNER" && (
          <a
            className="btn"
            href={judge.route + "?competitionId=" + encodeURIComponent(c.id)}
          >
            Chấm bài (Judge Desk)
          </a>
        )}
        <a href={"/c/" + c.id}>
          <T s={"Event page"} />
        </a>
        {role === "OWNER" && (
          <a className="btn alt" href={"/c/" + c.id + "?edit=true"}>
            <T s={"Customize"} />
          </a>
        )}
        <T s={role} />
      </div>
      <Tabs
        index={tab}
        onChange={(i) => {
          set(i);
          location.hash = String(i);
        }}
        names={[
          "Overview & Analytics",
          "Applicants & Teams",
          "Submissions & Scores",
          "Teams Moving On",
          "Announcements",
          "Prizes & Certificates",
          "Shared Access",
        ]}
      />
      {tab === 2 && (
        <section className="panel stack" style={{ gap: 6 }}>
          <strong>Review submitted work</strong>
          <span className="muted">
            Open Judge Desk to review evidence, save scores and send feedback.
          </span>
          {admin && (
            <a className="btn" href={judge.route + "?competitionId=" + encodeURIComponent(c.id)}>
              Open Judge Desk
            </a>
          )}
        </section>
      )}
      {tab === 3 && (
        <section className="panel stack" style={{ gap: 6 }}>
          <strong>Select teams for the next round</strong>
          <span className="muted">
            First save scores in Judge Desk, then mark the teams that advance here.
          </span>
        </section>
      )}
      {alert}
      {tab === 0 && (
        <>
          <div className="pairs">
            {[
              c.views + " views",
              rows.length + " applications",
              c.teams.length + " pool teams",
              ...c.rounds.map(
                (r: any) =>
                  r.name +
                  " · " +
                  entries.filter((s: any) => s.roundId === r.id).length +
                  " submissions",
              ),
            ].map((x) => (
              <h2 className="panel" key={x}>
                <T s={x} />
              </h2>
            ))}
          </div>
          {Object.entries(counts).map(([k, n]) => (
            <label key={k}>
              <T s={k} /> · {n}
              <progress className="block w-full" max={rows.length} value={n} />
            </label>
          ))}
        </>
      )}
      {tab === 1 && (
        <>
          <button className="btn alt" onClick={() => csv(rows)}>
            <T s={"Export CSV"} />
          </button>
          {rows.map((t: any) => (
            <section className="stack panel" key={t.id}>
              <h2>
                {t.name} · <T s={t.application.status} />
              </h2>
              {t.slogan}
              <details>
                <summary>
                  <T s={"Application details"} />
                </summary>
                {t.members.map((m: any) => (
                  <a
                    className="block"
                    key={m.userId}
                    href={"/user/" + m.userId}
                  >
                    {m.user.name}
                  </a>
                ))}
                {Object.entries(t.application.responses).map(([k, x]) => (
                  <p key={k}>
                    {c.registrationSchema[Number(k.split("-")[0])]?.label} ·{" "}
                    {
                      t.members.find((m: any) => k.endsWith(m.userId))?.user
                        .name
                    }{" "}
                    ·{" "}
                    {String(x).startsWith("data:application/") ? (
                      <a download href={String(x)}>
                        <T s={"Download"} />
                      </a>
                    ) : (
                      String(x)
                    )}
                  </p>
                ))}
              </details>
              {admin && (
                <div className="row">
                  {["Approve", "Reject"].map((x) => (
                    <button
                      className="btn"
                      key={x}
                      onClick={() =>
                        act("review", {
                          teamId: t.id,
                          value: x + (x === "Approve" ? "d" : "ed"),
                        })
                      }
                    >
                      <T s={x} />
                    </button>
                  ))}
                </div>
              )}
            </section>
          ))}
        </>
      )}
      {(tab === 2 || tab === 3) && (
        <>
          {field("round", "Round", [
            "All",
            ...c.rounds.map((r: any) => r.name),
          ])}
          {entries.filter(
            (s: any) => !v.round || v.round === "All" || s.round === v.round,
          ).length === 0 ? (
            <section className="panel stack">
              <strong>No submissions yet</strong>
              <span className="muted">
                Teams need to submit their work in Rounds &amp; submit before this list can be reviewed.
              </span>
              <a href={"/c/" + c.id}>Open event page →</a>
            </section>
          ) : entries
            .filter(
              (s: any) => !v.round || v.round === "All" || s.round === v.round,
            )
            .map((s: any) => (
              <section className="panel stack" key={s.id}>
                <h2>
                  {s.team.name} · <T s={s.round} />
                </h2>
                <p>{s.notes}</p>
                {s.link && <a href={s.link}>{s.link}</a>}
                {s.file && (
                  <a download href={s.file}>
                    <T s={"Download file"} />
                  </a>
                )}
                <strong>
                  <T s={"Score"} /> {s.score ?? "—"} · {s.feedback}{" "}
                  {s.advancing && <T s={"Advancing"} />}
                </strong>
                {tab === 2 && role !== "VIEWER" && (
                  <>
                    {field(s.id, "Score (0–100)", "number", {
                      min: 0,
                      max: 100,
                    })}
                    {field(s.id + "feedback", "Judge Feedback", "textarea")}
                    <button
                      className="btn"
                      onClick={() =>
                        act("judge", {
                          teamId: s.team.id,
                          id: s.id,
                          score: v[s.id],
                          feedback: v[s.id + "feedback"],
                        })
                      }
                    >
                      <T s={"Save score"} />
                    </button>
                  </>
                )}
                {tab === 3 && admin && !s.advancing && (
                  <button
                    className="btn"
                    onClick={() =>
                      act("advance", { teamId: s.team.id, id: s.id })
                    }
                  >
                    <T s={"Mark Advancing"} />
                  </button>
                )}
              </section>
            ))}
        </>
      )}
      {tab === 4 && (
        <>
          {admin && (
            <>
              <section className="panel stack" style={{ gap: 6 }}>
                <strong>Send an announcement to participants</strong>
                <span className="muted">
                  New announcements appear in the event Updates tab and in each participant's notification bell.
                </span>
              </section>
              {field("round", "Audience", [
                "All",
                ...c.rounds.map((r: any) => r.name),
              ])}
              {field("message", "Announcement", "textarea")}
              <button className="btn" onClick={() => act("announce", v)}>
                <T s={"Post announcement"} />
              </button>
            </>
          )}
          {c.announcements.map((a: any) => (
            <p key={a.id}>
              <T s={a.round} /> · {a.message}
            </p>
          ))}
        </>
      )}
      {tab === 5 &&
        rows.map((t: any) => (
          <section className="panel stack" key={t.id}>
            <h2>
              {t.name} · <T s={t.application.award} />
            </h2>
            {admin && (
              <>
                {field(t.id, "Award", [
                  "1st Prize",
                  "2nd Prize",
                  "Finalist",
                  "Participant",
                ])}
                <button
                  className="btn"
                  onClick={() => act("award", { teamId: t.id, value: v[t.id] })}
                >
                  <T s={"Issue certificate"} />
                </button>
              </>
            )}
          </section>
        ))}
      {tab === 6 && (
        <>
          {role === "OWNER" && (
            <>
              {field("email", "Registered email", "email")}
              {field("role", "Permission", ["ADMIN", "JUDGE", "VIEWER"])}
              <button className="btn" onClick={() => act("share", v)}>
                <T s={"Invite"} />
              </button>
            </>
          )}
          {c.access.map((a: any) => (
            <p key={a.userId}>
              {a.user.name} · <T s={a.role} />
            </p>
          ))}
        </>
      )}
    </main>
  );
}
