"use client";
import { T, useT } from "@/ui/i18n";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { profileFields, strength, skills } from "@/lib/options";
import { useForm, send } from "./fields";
export default function Profile({ id, owner, initial, events, projects }: any) {
  const text = useT();
  const params = useSearchParams();
  const { v, change, run, field, multi, alert } = useForm(initial),
    [edit, toggle] = useState(owner && params.has("edit")),
    [copied, copy] = useState(false);
  const score = strength({
    ...initial,
    projects: projects.length ? projects : initial.projects,
    competitions: events.length ? events : initial.competitions,
  });
  const list = (k: string) => (initial[k] || "").split("\n").filter(Boolean);
  return (
    <main className="wrap stack">
      <div
        className="cover"
        style={
          initial.cover
            ? { backgroundImage: 'url("' + initial.cover + '")' }
            : {}
        }
      />
      <section className="panel stack">
        <div className="row flex-wrap">
          {initial.avatar && (
            <img
              src={initial.avatar}
              className="rounded-full w-20 h-20 object-cover"
              alt="Avatar"
            />
          )}
          <h1>{initial.name}</h1>
          {initial.tribe}
          <button
            className="btn alt ml-auto"
            onClick={async () => {
              await navigator.clipboard.writeText(location.href);
              copy(true);
            }}
          >
            <T s={copied ? "Copied" : "Share profile"} />
          </button>
          {owner && (
            <button className="btn" onClick={() => toggle(!edit)}>
              <T s={"Edit profile"} />
            </button>
          )}
        </div>
        <p>{initial.bio}</p>
        <div className="row flex-wrap">
          <T s={"Based in"} /> {initial.province || "—"} <T s={"· Domain"} />{" "}
          {initial.domain || "—"} <T s={"· Projects"} />{" "}
          {projects.length + list("projects").length} <T s={"· Competitions"} />{" "}
          {events.length + list("competitions").length}
        </div>
        <strong>
          <T s={"Profile strength"} /> {score}%
        </strong>
        <progress max={100} value={score} />
        {edit && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                await send("users/" + id, v, "PATCH");
                location.reload();
              });
            }}
          >
            <div className="pairs">
              {Object.entries(profileFields)
                .filter(([k]) => k !== "skills")
                .map(([k, label]) =>
                  field(
                    k,
                    label + (k === "name" ? "*" : ""),
                    k === "tribe"
                      ? ["Ferno", "Ocea", "Jade", "Aura"]
                      : k === "birthday"
                        ? "date"
                        : k === "bio"
                          ? "textarea"
                          : "text",
                  ),
                )}
            </div>
            {multi("skills", "Skillsets", skills, 5)}
            {["project", "competition"].map((k) => (
              <div key={k}>
                {field(k + "s", "Manual " + k + "s (one per line)", "textarea")}
                <button
                  type="button"
                  onClick={() => {
                    const name = prompt(text("Title"));
                    if (name)
                      change(
                        k + "s",
                        [v[k + "s"], name].filter(Boolean).join("\n"),
                      );
                  }}
                >
                  <T s={"+ Add"} /> <T s={k} />
                </button>
              </div>
            ))}
            {alert}
            <button className="btn">
              <T s={"Save profile"} />
            </button>
          </form>
        )}
      </section>
      <div className="pairs">
        {["About", "Expertise", "Projects", "Competitions"].map((title, i) => (
          <section className="panel stack" key={title}>
            <h2>
              <T s={title} />
            </h2>
            {i < 2 ? (
              Object.entries(profileFields)
                .slice(i ? 13 : 5, i ? 16 : 13)
                .map(([k, label]) => (
                  <div key={k}>
                    <T s={label} /> ·{" "}
                    {initial[k]?.toString().startsWith("http") ? (
                      <a className="underline" href={initial[k]}>
                        <T s={"Open link"} />
                      </a>
                    ) : Array.isArray(initial[k]) ? (
                      initial[k].map(text).join(", ")
                    ) : (
                      initial[k] || "—"
                    )}
                  </div>
                ))
            ) : (
              <>
                {(i === 2 ? projects : events).map((x: any) => (
                  <a key={x.id} href={(i === 2 ? "/projects/" : "/c/") + x.id}>
                    {x.title}
                    {x.award && (
                      <strong className="block">
                        <T s={"Certificate ·"} /> <T s={x.award} /> ·{" "}
                        {initial.name}
                      </strong>
                    )}
                  </a>
                ))}
                {list(title.toLowerCase()).map((x: string, j: number) => (
                  <div key={j}>{x}</div>
                ))}
              </>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
