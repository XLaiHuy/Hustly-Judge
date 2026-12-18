"use client";
import { T, useT } from "@/ui/i18n";

import { useState, useEffect } from "react";
export async function send(path: string, data: any = {}, method = "POST") {
  const res = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const value = await res.json().catch(() => ({}));
  if (!res.ok) throw Error(value.error || "Please check your entries.");
  return value;
}
export function useForm(initial: any = {}) {
  const text = useT();
  const [v, set] = useState<any>(initial);
  const [error, err] = useState("");
  const [busy, wait] = useState(false);
  const change = (k: string, x: any) => set((old: any) => ({ ...old, [k]: x }));
  async function run(work: () => Promise<any>) {
    if (busy) return;
    wait(true);
    err("");
    try {
      await work();
    } catch (e) {
      err((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function field(
    k: string,
    label: string,
    kind: string | string[] = "text",
    props: any = {},
  ) {
    const common = {
      value: v[k] ?? (kind === "color" ? "#101114" : ""),
      onChange: (e: any) => change(k, e.target.value),
      required: label.endsWith("*"),
      ...props,
    };
    return (
      <label key={k}>
        {kind === "checkbox" ? (
          <input
            type="checkbox"
            checked={!!v[k]}
            onChange={(e) => change(k, e.target.checked)}
          />
        ) : null}{" "}
        <T s={label} />
        {Array.isArray(kind) ? (
          <select {...common}>
            <option
              value=""
              disabled={[
                "theme",
                "density",
                "sort",
                "lang",
                "timezone",
                "date",
                "reminder",
                "mode",
                "template",
                "category",
                "sub",
              ].includes(k)}
            >
              {text("Select…")}
            </option>
            {kind.map((o) => (
              <option key={o} value={o}>
                {text(o)}
              </option>
            ))}
          </select>
        ) : kind === "textarea" ? (
          <textarea rows={4} {...common} />
        ) : kind !== "checkbox" ? (
          <input type={kind} {...common} />
        ) : null}
      </label>
    );
  }
  function multi(
    k: string,
    label: string,
    options: string[],
    max = options.length,
  ) {
    const list: string[] = Array.isArray(v[k]) ? v[k] : [];
    return (
      <fieldset>
        <legend>
          <T s={label} /> · {list.length}/{max}
        </legend>
        {options.map((x) => (
          <button
            key={x}
            type="button"
            className={"chip " + (list.includes(x) ? "chosen" : "")}
            onClick={() =>
              list.includes(x)
                ? change(
                    k,
                    list.filter((y) => y !== x),
                  )
                : list.length < max && change(k, [...list, x])
            }
          >
            <T s={x} />
          </button>
        ))}
      </fieldset>
    );
  }
  return {
    v,
    set,
    change,
    run,
    field,
    multi,
    busy,
    err,
    alert: error ? (
      <strong role="alert">
        <T s={error} />
      </strong>
    ) : null,
  };
}
export function Modal({
  children,
  close,
}: {
  children: React.ReactNode;
  close: () => void;
}) {
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [close]);
  return (
    <div
      className="veil"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section role="dialog" aria-modal="true" className="sheet panel stack">
        <button type="button" className="self-end" onClick={close}>
          <T s={"Close ×"} />
        </button>
        {children}
      </section>
    </div>
  );
}
