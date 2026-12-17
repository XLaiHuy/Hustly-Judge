"use client";
import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown, X, Send, Search } from "lucide-react";
import type { Item } from "@/lib/db";
import { useDemo } from "./shell";
import { useForm, send } from "./fields";
import { categories, sorts, types } from "@/lib/options";
import { CompetitionCard, traffic } from "./competition-card";
import Rail from "./rail";
import Detail from "./detail";
function Modal({ item }: { item: Item }) {
  const { t } = useDemo();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const close = () => window.history.replaceState(null, "", "/");
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="relative">
        <button
          className="absolute right-5 top-5"
          aria-label={t("Close")}
          onClick={close}
        >
          <X />
        </button>
        <Detail item={item} />
      </div>
    </dialog>
  );
}

const groups = [
  "status",
  "type",
  "category",
  "hostType",
  "audience",
  "format",
  "location",
] as const;
type Key = (typeof groups)[number];
const labels = {
  status: "Status",
  type: "Competition Type",
  category: "Categories",
  hostType: "Host Type",
  audience: "Open To",
  format: "Format",
  location: "Location",
};
const values: Partial<Record<Key, string[]>> = {
  status: ["Upcoming", "Open", "Ongoing", "Completed"],
  type: types,
  category: Object.keys(categories),
  hostType: ["Student organization", "Business / Organization"],
  audience: ["High School Student", "University Student", "Professional"],
  format: ["Online", "Offline", "Hybrid"],
};
function facet(c: Item, k: Key) {
  if (k === "hostType")
    return ["University", "Club", "Student organization"].includes(c.hostType)
      ? "Student organization"
      : "Business / Organization";
  if (k === "category" && ["Marketing", "Arts"].includes(c.category))
    return "Graphic & UI Design";
  if (k === "audience" && c.audience === "Graduate") return "Professional";
  return k === "format"
    ? (c.info as any).format || (c.location === "Online" ? "Online" : "Offline")
    : c[k];
}
function Suggest() {
  const { vi, t } = useDemo(),
    { v, field, change, alert, busy, run } = useForm(),
    [done, set] = useState(false);
  useEffect(() => {
    if (done) {
      const id = setTimeout(() => set(false), 4200);
      return () => clearTimeout(id);
    }
  }, [done]);
  return (
    <form
      className="panel row suggest"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          await send("competition-requests", { content: v.content });
          change("content", "");
          set(true);
        });
      }}
    >
      <span className="icon">
        <Search size={18} />
      </span>
      <div className="grow">
        <h3>
          {vi
            ? "Không thấy cuộc thi bạn quan tâm?"
            : "Can't find a competition?"}
        </h3>
        <p>
          {vi
            ? "Gửi link cho chúng tôi — sẽ thêm trong 24h"
            : "Send us a link — we'll add it within 24 hours"}
        </p>
        {alert}
      </div>
      <div className="row">
        {field("content", "", "text", {
          placeholder: t("Paste a link or competition name"),
          "aria-label": t("Paste a link or competition name"),
          minLength: 2,
          maxLength: 500,
          required: true,
        })}
        <button className="white-btn row" disabled={busy}>
          <Send size={14} />
          {t("Send")}
        </button>
      </div>
      {done && (
        <output role="status" className="toast">
          {vi
            ? "Đã nhận đề xuất! Chúng tôi sẽ cập nhật trong 24h"
            : "Suggestion received! We'll update the list within 24 hours."}
        </output>
      )}
    </form>
  );
}
export default function Feed({
  items,
  portfolio,
}: {
  items: Item[];
  portfolio: any;
}) {
  const { vi, user, t } = useDemo(),
    prefs = user?.settings || {};
  const selectedId = useSearchParams().get("c"),
    selected = items.find((i) => i.id === selectedId);
  const [sort, order] = useState(prefs.sort || "Default"),
    [prize, toggle] = useState(false),
    [sub, pick] = useState(""),
    [more, expand] = useState(false),
    [mobile, show] = useState(false),
    [search, input] = useState(""),
    [query, find] = useState("");
  const [filters, set] = useState<Record<string, string[]>>({
    category: (prefs.categories || []).map((x: string) =>
      ["Arts", "Marketing"].includes(x) ? "Graphic & UI Design" : x,
    ),
    type: prefs.types || [],
    status: prefs.open ? ["Open"] : prefs.statuses || [],
  });
  const total =
    Object.values(filters).flat().length + Number(prize) + Number(!!sub);
  function matches(i: Item, skip?: Key) {
    return (
      (!prize || !!i.prize) &&
      (!sub || skip === "category" || (i.info as any).sub === sub) &&
      [
        i.title,
        i.host,
        i.description,
        t(i.category),
        t(i.type),
        t((i.info as any).sub),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      groups.every(
        (k) =>
          k === skip ||
          !filters[k]?.length ||
          filters[k].includes(facet(i, k)) ||
          (k === "audience" && i.audience === "Everyone"),
      )
    );
  }
  const visible = items
    .filter((i) => matches(i))
    .sort((a, b) =>
      sort === "Closing soon"
        ? Number(b.status === "Open") - Number(a.status === "Open") ||
          +a.deadline - +b.deadline
        : sort === "Newest"
          ? +b.createdAt - +a.createdAt
          : sort === "Trending"
            ? traffic(b) - traffic(a)
            : 0,
    );
  return (
    <main className="feed">
      <form
        className="row search"
        onSubmit={(e) => {
          e.preventDefault();
          find(search.trim());
        }}
      >
        <input
          aria-label={t("Search")}
          placeholder={
            vi
              ? "Tìm cuộc thi theo tên, kỹ năng hoặc từ khóa"
              : "Search competitions by title, skill or keyword"
          }
          value={search}
          onChange={(e) => {
            input(e.target.value);
            if (!e.target.value) find("");
          }}
        />
        <button className="white-btn">{t("Search")}</button>
        <select
          aria-label={t("Sort")}
          style={{ maxWidth: 165 }}
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          {sorts.map((x) => (
            <option key={x} value={x}>
              {t(x)}
            </option>
          ))}
        </select>
      </form>
      <div className="columns">
        <aside className={"panel filters " + (mobile ? "expanded" : "")}>
          <div className="row justify-between">
            <strong className="desktop">{t("Filters")}</strong>
            <button className="mobile" onClick={() => show(!mobile)}>
              {t("Filters")} {mobile ? "−" : "+"}
            </button>
            {!!total && <small>{total}</small>}
            <button
              className="ml-auto"
              onClick={() => {
                set({});
                toggle(false);
                pick("");
                input("");
                find("");
                order("Default");
              }}
            >
              {total ? t("× Clear all") : t("Reset")}
            </button>
          </div>
          <label className="row">
            <input
              type="checkbox"
              checked={prize}
              onChange={(e) => toggle(e.target.checked)}
            />
            {t("Has Prize")}
          </label>
          {groups.map((key) => {
            const choices =
                values[key] ||
                Array.from(new Set(items.map((i) => facet(i, key)))),
              active = filters[key] || [];
            return (
              <details key={key} open>
                <summary className="row justify-between">
                  {t(labels[key])}
                  <ChevronDown size={14} />
                </summary>
                {choices
                  .filter(
                    (x, i) =>
                      key !== "category" || more || i < 5 || active.includes(x),
                  )
                  .map((value) => {
                    const pool = items.filter(
                      (i) =>
                        matches(i, key) &&
                        (facet(i, key) === value ||
                          (key === "audience" && i.audience === "Everyone")),
                    );
                    return (
                      <div key={value} className="facet">
                        <label className="row">
                          <input
                            type="checkbox"
                            checked={active.includes(value)}
                            disabled={!pool.length && !active.includes(value)}
                            onChange={(e) => {
                              if (key === "category") pick("");
                              set({
                                ...filters,
                                [key]: e.target.checked
                                  ? [...active, value]
                                  : active.filter((x) => x !== value),
                              });
                            }}
                          />
                          <span className="grow" title={t(value)}>
                            {t(value)}
                          </span>
                          <small>{pool.length}</small>
                        </label>
                        {key === "category" && (
                          <details className="subs">
                            <summary
                              aria-label={
                                t(value) + " · " + t("Sub-categories")
                              }
                            >
                              ›
                            </summary>
                            {categories[value].map((x) => (
                              <label key={x} className="row">
                                <input
                                  type="checkbox"
                                  checked={sub === x}
                                  onChange={() => {
                                    pick(sub === x ? "" : x);
                                    if (!active.includes(value))
                                      set({ ...filters, category: [] });
                                  }}
                                />
                                {t(x)} ·{" "}
                                {
                                  pool.filter((i) => (i.info as any).sub === x)
                                    .length
                                }
                              </label>
                            ))}
                          </details>
                        )}
                      </div>
                    );
                  })}
                {key === "category" && (
                  <button onClick={() => expand(!more)}>
                    {more ? t("Collapse") : t("Show more") + " (4)"}
                  </button>
                )}
              </details>
            );
          })}
        </aside>
        <section className="min-w-0">
          <Suggest />
          <p className="count">
            {vi ? "Hiển thị" : "Showing"}{" "}
            {visible.length ? "1–" + visible.length : 0}{" "}
            {vi ? "trong số" : "of"} {items.length}{" "}
            {vi ? "cuộc thi" : "competitions"}
          </p>
          {visible.map((item) => (
            <CompetitionCard key={item.id} item={item} modal />
          ))}
          {!visible.length && (
            <p className="panel">{t("No matching competitions.")}</p>
          )}
        </section>
        <Rail items={items} portfolio={portfolio} />
      </div>
      {selected && <Modal item={selected} />}
    </main>
  );
}
