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
    [applicantFilter, setApplicantFilter] = useState("Pending"),
    { v, field, run, alert } = useForm({
      round: "All",
      role: "VIEWER",
      audienceScope: "all_teams",
    });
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
  const applicantRows = rows.filter(
    (t: any) =>
      applicantFilter === "All" || t.application.status === applicantFilter,
  );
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
        {(admin || role === "JUDGE") && (
          <a
            className="btn"
            href={judge.route + "?competitionId=" + encodeURIComponent(c.id)}
          >
            <T s="Open Judge Desk" />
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
          "Submissions & Judging",
          "Advancing Teams",
          "Announcements",
          "Prizes & Certificates",
          "Shared Access",
        ]}
      />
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
          <div className="row">
            {["Pending", "Approved", "Rejected", "All"].map((status) => (
              <button
                className={applicantFilter === status ? "btn" : "btn alt"}
                key={status}
                onClick={() => setApplicantFilter(status)}
              >
                <T s={status} /> ·{" "}
                {status === "All"
                  ? rows.length
                  : rows.filter((t: any) => t.application.status === status)
                      .length}
              </button>
            ))}
          </div>
          {applicantRows.length === 0 ? (
            <p className="muted">
              <T s={"No applications in this status"} />
            </p>
          ) : (
            applicantRows.map((t: any) => (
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
                {admin && t.application.status === "Pending" && (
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
            ))
          )}
        </>
      )}
      {(tab === 2 || tab === 3) && (
        <>
          {field("round", "Round", [
            "All",
            ...c.rounds.map((r: any) => r.name),
          ])}
          {entries
            .filter(
              (s: any) =>
                (tab === 2 || s.advancing) &&
                (!v.round || v.round === "All" || s.round === v.round),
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
                <div>
                  v{s.versionNumber} · <T s={s.revisionStatus} />{" "}
                  {s.advancing &&
                    " · Top " +
                      c.rounds.find((r: any) => r.id === s.roundId)?.judgeRound
                        ?.topN}
                </div>
                <a
                  className="btn alt"
                  href={
                    judge.route +
                    "?competitionId=" +
                    c.id +
                    "&roundId=" +
                    (c.rounds.find((r: any) => r.id === s.roundId)?.judgeRound
                      ?.id ?? s.roundId)
                  }
                >
                  <T s="Open on Judge Desk" />
                </a>
              </section>
            ))}
        </>
      )}
      {tab === 4 && (
        <>
          {admin && (
            <>
              {field("audienceScope", "Audience", [
                "all_teams",
                "approved_teams",
                "advancing_teams",
                "round_submitters",
              ])}
              {v.audienceScope === "round_submitters" &&
                field(
                  "target",
                  "Round",
                  c.rounds.map((r: any) => r.name),
                )}
              {field("message", "Announcement", "textarea")}
              <button
                className="btn"
                onClick={() =>
                  act("announce", {
                    ...v,
                    targetRoundId: c.rounds.find(
                      (r: any) => r.name === v.target,
                    )?.id,
                  })
                }
              >
                <T s={"Post announcement"} />
              </button>
            </>
          )}
          {c.announcements.map((a: any) => (
            <p key={a.id}>
              <strong>
                <T s={a.audienceScope} /> · <T s={a.round} /> ·{" "}
                {a.recipientCount} <T s="recipients" /> · {a.readers.length}/
                {a.recipientCount} <T s="read" /> · <T s={a.emailStatus} />
              </strong>
              <br />
              {a.message}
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
