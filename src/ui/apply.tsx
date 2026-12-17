"use client";
import { T } from "@/ui/i18n";

import { useState } from "react";
import { send, useForm } from "./fields";
import { useDemo } from "./shell";
export function Upload({
  label,
  onChange,
  accept = ".pdf,.pptx,.docx,.zip",
}: any) {
  const [error, set] = useState("");
  return (
    <label>
      <T s={label} /> <T s={"· up to 5 MB"} />
      <input
        className="sr-only"
        type="file"
        accept={accept}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          if (f.size > 5000000) {
            set("Choose a smaller file");
            return;
          }
          const reader = new FileReader();
          reader.onload = () => {
            onChange(reader.result);
            set("Attached · " + f.name);
          };
          reader.readAsDataURL(f);
        }}
      />
      <span className="chip inline-block cursor-pointer">
        <T s="Choose file" />
      </span>{" "}
      <T s={error} />
    </label>
  );
}
export default function Apply({ c, team, matches }: any) {
  const { user } = useDemo(),
    [step, next] = useState(0);
  const { v, change, field, run, alert, busy, err } = useForm({
    name: team?.name,
    slogan: team?.slogan,
    cover: team?.cover,
    emails: [],
    ids: [],
    others: [],
  });
  const members = [
    ...(team?.members.map((m: any) => m.user) || [user]),
    ...v.others,
  ];
  const solo = c.info.template === "Individual competition",
    path = "competitions/" + c.id + "/teams";
  function questions(scope: string, id = "") {
    return c.registrationSchema.map((q: any, i: number) => {
      if (q.scope !== scope) return null;
      const k = i + "-" + id,
        label = q.label + (q.required ? "*" : ""),
        choices = q.options?.split(",").map((x: string) => x.trim()) || [];
      return (
        <div key={k}>
          <p>{q.helper}</p>
          {q.type === "File upload" ? (
            <Upload label={label} onChange={(x: string) => change(k, x)} />
          ) : q.type === "Checkboxes" ? (
            <fieldset>
              <legend>
                <T s={label} />
              </legend>
              {choices.map((x: string) => (
                <label key={x}>
                  <input
                    type="checkbox"
                    checked={v[k]?.includes(x) || false}
                    onChange={(e) =>
                      change(
                        k,
                        e.target.checked
                          ? [...(v[k] || []), x]
                          : v[k].filter((a: string) => a !== x),
                      )
                    }
                  />
                  {x}
                </label>
              ))}
            </fieldset>
          ) : q.type === "Multiple choice" ? (
            <fieldset>
              <legend>
                <T s={label} />
              </legend>
              {choices.map((x: string) => (
                <label key={x}>
                  <input
                    style={{ width: "auto" }}
                    type="radio"
                    name={k}
                    required={q.required}
                    checked={v[k] === x}
                    onChange={() => change(k, x)}
                  />
                  {x}
                </label>
              ))}
            </fieldset>
          ) : (
            field(
              k,
              label,
              q.type === "Dropdown"
                ? choices
                : q.type === "Linear scale (1-5)"
                  ? ["1", "2", "3", "4", "5"]
                  : q.type === "Paragraph"
                    ? "textarea"
                    : q.type === "Date"
                      ? "date"
                      : "text",
            )
          )}
        </div>
      );
    });
  }
  return (
    <main className="wrap stack">
      <p>
        {c.title} · {step + 1}/2
      </p>
      <h1>
        <T
          s={
            step
              ? solo
                ? "Additional Questions"
                : "Team Members"
              : solo
                ? "About you"
                : "Your Team"
          }
        />
      </h1>
      <form
        className="panel stack"
        onSubmit={(e) => {
          e.preventDefault();
          const missing = c.registrationSchema.find(
            (q: any, i: number) =>
              q.required &&
              (step ? q.scope !== "Team" : q.scope === "Team") &&
              (q.scope === "Member"
                ? members.map((m: any) => m.id)
                : [""]
              ).some((id: string) => !v[i + "-" + id]?.length),
          );
          if (missing) {
            err("Please answer " + missing.label);
            return;
          }
          if (!step) {
            err("");
            next(1);
            return;
          }
          run(async () => {
            const responses = Object.fromEntries(
              Object.entries(v)
                .filter(([k]) => /^\d+-/.test(k))
                .map(([k, x]) => [k, Array.isArray(x) ? x.join(" | ") : x]),
            );
            await send(path, {
              name: v.name,
              slogan: v.slogan,
              cover: v.cover,
              emails: v.emails,
              ids: v.ids,
              responses,
              action: "apply",
            });
            location.assign("/your-activities");
          });
        }}
      >
        {!step ? (
          <>
            {solo ? (
              <h2>{user.name}</h2>
            ) : (
              <>
                {field("name", "Team name*")}
                {field("slogan", "Team slogan*")}
                {field("cover", "Team cover URL", "url")}
                <p>
                  {c.info.min || 1}–{c.info.max || 10} <T s={"members"} />
                </p>
              </>
            )}
            {questions("Team")}
          </>
        ) : (
          <>
            {members.map((m: any) => (
              <section key={m.id} className="stack panel">
                <h3>{m.name}</h3>
                <p>
                  <T s={"University ·"} /> {m.profile.university || "—"}{" "}
                  <T s={"/ Province ·"} /> {m.profile.province || "—"}{" "}
                  <T s={"/ Tribe ·"} /> {m.profile.tribe || "—"}
                </p>
                {questions("Member", m.id)}
              </section>
            ))}
            {!solo && (
              <>
                <label>
                  <T s={"From Pool"} />
                  <select
                    value={v.pool || ""}
                    onChange={(e) => change("pool", e.target.value)}
                  >
                    <option value="">
                      <T s={"Select member"} />
                    </option>
                    {matches
                      .filter(
                        (m: any) =>
                          !members.some((x: any) => x.id === m.userId),
                      )
                      .map((m: any) => (
                        <option key={m.userId} value={m.userId}>
                          {m.user.name}
                        </option>
                      ))}
                  </select>
                </label>
                {field("email", "Or member email", "email")}
                <button
                  className="btn alt"
                  type="button"
                  onClick={() =>
                    run(async () => {
                      const emails = v.email
                          ? [...v.emails, v.email.trim().toLowerCase()]
                          : v.emails,
                        ids = v.pool ? [...v.ids, v.pool] : v.ids;
                      if (!v.email && !v.pool)
                        throw Error("Choose a member or enter an email");
                      const others = await send(path, {
                        action: "lookup",
                        emails,
                        ids,
                      });
                      change("others", others);
                      change("ids", ids);
                      change("emails", emails);
                      change("pool", "");
                      change("email", "");
                    })
                  }
                >
                  <T s={"Add member"} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    ["emails", "ids", "others"].forEach((k) => change(k, []))
                  }
                >
                  <T s={"Clear added members"} />
                </button>
              </>
            )}
            {questions("Additional")}
            <button type="button" onClick={() => next(0)}>
              <T s={"Back"} />
            </button>
          </>
        )}
        {alert}
        <button disabled={busy} className="btn">
          <T s={step ? "Submit application" : "Next"} />
        </button>
      </form>
    </main>
  );
}
