"use client";
import { T, useT } from "@/ui/i18n";

import { useState } from "react";
import { useForm, Modal, send } from "./fields";
import { Upload } from "./apply";
import { categories, types } from "@/lib/options";
import {
  locations,
  formats,
  questionTypes,
  choices,
  templates,
  model,
} from "@/lib/catalog";
import { judge } from "@/features/registry";
const empty = {
  rounds: [],
  contacts: [],
  questions: [],
  prizes: [],
  location: "Online",
  format: "Online",
  min: 1,
  max: 5,
  mode: "hustly form",
  template: templates[0],
};
const definitions: Record<string, Record<string, string>> = {
  rounds: {
    name: "Round name",
    description: "Description",
    rules: "Rules",
    start: "Start date",
    end: "End date",
  },
  prizes: { title: "Prize title", description: "Description" },
  contacts: {
    avatar: "Avatar URL",
    name: "Name",
    role: "Role",
    socialUrl: "Social URL",
  },
  questions: {
    label: "Question",
    helper: "Helper text",
    options: "Choices (comma separated)",
    required: "Required",
    scope: "Ask",
    type: "Question type",
  },
};
export function Repeater({ form, k, title, fields, initial = {} }: any) {
  const text = useT();
  const { v, change } = form,
    rows = v[k] || [];
  return (
    <section className="stack">
      <h2>
        <T s={title} />
      </h2>
      {rows.map((r: any, i: number) => {
        function update(patch: any) {
          change(
            k,
            rows.map((x: any, j: number) => (j === i ? { ...x, ...patch } : x)),
          );
        }
        function move(j: number) {
          const copy = [...rows];
          copy.splice(j, 0, ...copy.splice(i, 1));
          change(k, copy);
        }
        return (
          <div key={i} className="panel stack">
            <div className="pairs">
              {Object.entries(fields || definitions[k]).map(([name, label]) => {
                if (name === "options" && !choices.includes(r.type))
                  return null;
                const opts =
                  name === "scope"
                    ? ["Team", "Member", "Additional"]
                    : name === "type"
                      ? questionTypes
                      : null;
                const props = {
                  value: r[name] ?? "",
                  onChange: (e: any) => update({ [name]: e.target.value }),
                };
                return (
                  <label key={name}>
                    <T s={String(label)} />
                    {opts ? (
                      <select {...props}>
                        {opts.map((o) => (
                          <option key={o} value={o}>
                            {text(o)}
                          </option>
                        ))}
                      </select>
                    ) : name === "required" ? (
                      <input
                        type="checkbox"
                        checked={!!r.required}
                        onChange={(e) => update({ required: e.target.checked })}
                      />
                    ) : ["description", "rules"].includes(name) ? (
                      <textarea {...props} />
                    ) : (
                      <input
                        type={
                          ["start", "end"].includes(name)
                            ? "datetime-local"
                            : name === "needed"
                              ? "number"
                              : "text"
                        }
                        {...props}
                      />
                    )}
                  </label>
                );
              })}
            </div>
            <div className="row">
              <button disabled={!i} onClick={() => move(i - 1)}>
                ↑
              </button>
              <button
                disabled={i === rows.length - 1}
                onClick={() => move(i + 1)}
              >
                ↓
              </button>
              <button onClick={() => change(k, [...rows, { ...r }])}>
                <T s={"Duplicate"} />
              </button>
              <button
                onClick={() =>
                  change(
                    k,
                    rows.filter((_: any, j: number) => j !== i),
                  )
                }
              >
                <T s={"Delete"} />
              </button>
            </div>
          </div>
        );
      })}
      <button className="btn alt" onClick={() => change(k, [...rows, initial])}>
        <T s={"+ Add"} /> <T s={title} />
      </button>
    </section>
  );
}
export default function Wizard({ drafts, id }: any) {
  const text = useT();
  const [draftList, setDraftList] = useState<any[]>(drafts);
  const [savedMsg, setSavedMsg] = useState("");
  const draft = draftList.find((x: any) => x.id === id);
  const form = useForm(draft ? { ...empty, ...model(draft) } : empty);
  const { v, field, change, set, run, alert, busy } = form;
  const [step, next] = useState(0),
    [preview, show] = useState(false),
    [mode, status] = useState("");
  const save = (publish = false) => {
    setSavedMsg("");
    return run(async () => {
      const c = await send(
        "competitions",
        { ...v, action: publish ? "publish" : "draft" },
        v.id ? "PATCH" : "POST",
      );
      if (publish) {
        location.assign("/c/" + c.id);
        return;
      }
      change("id", c.id);
      setDraftList((old) => [
        c,
        ...old.filter((x: any) => x.id !== c.id),
      ]);
      window.history.replaceState(null, "", "/create-competition?draft=" + c.id);
      setSavedMsg(text("Draft saved"));
    });
  };
  function parse(file?: File) {
    if (!file) return;
    run(async () => {
      const data = new FormData();
      data.append("file", file);
      status("Reading file…");
      const res = await fetch("/api/competitions/autofill", {
        method: "POST",
        body: data,
      });
      const result = await res.json();
      status(result.mode || result.error);
      if (res.ok) set({ ...v, ...result.values });
    });
  }
  return (
    <main className="wrap stack">
      <div className="wizard-toolbar">
        <a href="/organizer">
          <T s={"← Back"} />
        </a>
        <details className="draft-menu">
          <summary>
            <T s={"Drafts"} /> {draftList.length}
          </summary>
          <div className="draft-menu-list">
            <a href="/create-competition">
              <T s={"+ New draft"} />
            </a>
            {draftList.map((x: any) => (
              <a key={x.id} href={"?draft=" + x.id}>
                {x.title || text("Untitled draft")}
              </a>
            ))}
          </div>
        </details>
        <button
          type="button"
          onClick={() => {
            set({ ...empty, id: v.id });
            setSavedMsg("");
            next(0);
          }}
        >
          <T s={"Reset form"} />
        </button>
        <button type="button" className="ml-auto" onClick={() => show(true)}>
          <T s={"Event page"} />
        </button>
        {savedMsg && (
          <small role="status" className="save-status">
            {savedMsg}
          </small>
        )}
        <button
          type="button"
          className="btn alt"
          disabled={busy}
          onClick={() => save()}
        >
          <T s={"Save draft"} />
        </button>
      </div>
      {!preview && alert}
      <p>
        <T s={"STEP"} /> {step + 1} / 2 · UTC+7
      </p>
      <h1>
        <T s={step ? "Registration Form Builder" : "Create a competition"} />
      </h1>
      {!step ? (
        <>
          <label
            className="panel stack border-dashed"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              parse(e.dataTransfer.files[0]);
            }}
          >
            <T s={"Drop a file here to auto-fill · PDF, DOCX, text or image"} />
            <span className="white-btn self-start">
              <T s="Choose file" />
            </span>
            <input
              className="sr-only"
              type="file"
              accept=".pdf,.docx,.txt,image/*"
              onChange={(e) => parse(e.target.files?.[0])}
            />
            <T s={mode} />
          </label>
          <judge.Panel />
          <section className="panel stack">
            <Upload
              label="Banner (1:1)"
              accept="image/png,image/jpeg,image/webp"
              onChange={(x: string) => change("banner", x)}
            />
            {v.banner && (
              <img
                className="w-40 aspect-square object-cover"
                src={v.banner}
                alt="Banner"
              />
            )}
            {field("title", "Title*")}
            {field("host", "Organization*")}
            {field("description", "Description*", "textarea")}
            <div className="pairs">
              {field("category", "Category*", Object.keys(categories))}
              {field("sub", "Sub-category*", categories[v.category] || [])}
              {field("type", "Competition Type*", types)}
              {field("hostType", "Host type*", [
                "University",
                "Community",
                "Business",
                "Club",
                "Other",
              ])}
              {field("location", "Location*", locations)}
              {field("format", "Format*", formats)}
              {field("audience", "Open to*", [
                "Everyone",
                "University Student",
                "High School Student",
                "Graduate",
              ])}
              {field("min", "Minimum team size", "number")}
              {field("max", "Maximum team size", "number")}
              {field("start", "Start date*", "datetime-local")}
              {field("end", "End date*", "datetime-local")}
              {field("appStart", "Application start*", "datetime-local")}
              {field("deadline", "Application deadline*", "datetime-local")}
              {field("booklet", "Booklet URL")}
              {field("facebook", "Facebook")}
              {field("instagram", "Instagram")}
              {field("web", "Website")}
              {field("email", "Contact email", "email")}
            </div>
          </section>
          <Repeater k="rounds" title="Round" form={form} />
          <Repeater k="prizes" title="Prize" form={form} />
          <Repeater k="contacts" title="Organizer" form={form} />
          <button
            className="btn"
            onClick={() => {
              next(1);
              scrollTo(0, 0);
            }}
          >
            <T s={"Next"} />
          </button>
        </>
      ) : (
        <>
          {field("mode", "Applicants register via", [
            "hustly form",
            "External link",
          ])}
          {v.mode === "External link" ? (
            <section className="panel stack">
              {field("external", "External registration URL*", "url")}
              <h2>
                <T s={"12 native features unavailable"} />
              </h2>
              <ol className="list-decimal pl-6">
                {[
                  "Application form",
                  "Profile autofill",
                  "Member responses",
                  "Application tracking",
                  "Duplicate protection",
                  "Registration alerts",
                  "Applicant review",
                  "Applicant CSV",
                  "Round uploads",
                  "Judging",
                  "Advancement",
                  "Certificates",
                ].map((x) => (
                  <li key={x}>
                    <T s={x} />
                  </li>
                ))}
              </ol>
            </section>
          ) : (
            <>
              {field("template", "Template", templates)}
              <Repeater
                k="questions"
                title="Question"
                form={form}
                initial={{
                  type: questionTypes[0],
                  scope: v.template === templates[0] ? "Team" : "Additional",
                }}
              />
              {field("mail", "Email me each submission", "checkbox")}
            </>
          )}
          <button onClick={() => next(0)}>
            <T s={"Back"} />
          </button>
          <button className="btn" onClick={() => show(true)}>
            <T s={"Review & create"} />
          </button>
        </>
      )}
      {!preview && alert}
      {preview && (
        <Modal close={() => show(false)}>
          <p>
            <T s={"Participant preview ·"} /> <T s={v.category} /> /{" "}
            <T s={v.sub} />
          </p>
          {v.banner && (
            <img
              alt=""
              className="w-48 aspect-square object-cover"
              src={v.banner}
            />
          )}
          <h1>{v.title}</h1>
          <h3>
            {v.host} · <T s={v.location} /> · <T s={v.format} />
          </h3>
          <p>{v.description}</p>
          <T s={"Apply by"} /> {v.deadline} · <T s={v.mode} />
          {v.rounds.map((r: any, i: number) => (
            <p key={i}>
              {r.name} · {r.rules} · {r.end}
            </p>
          ))}
          {v.prizes.map((r: any, i: number) => (
            <strong key={i}>{r.title}</strong>
          ))}
          {v.mode !== "External link" &&
            v.questions.map((q: any, i: number) => (
              <p key={i}>
                <T s={q.scope} /> · {q.label}
                {q.required ? "*" : ""} · <T s={q.type} />
              </p>
            ))}
          {alert}
          <button className="btn" disabled={busy} onClick={() => save(true)}>
            <T s={"Publish competition"} />
          </button>
        </Modal>
      )}
    </main>
  );
}
