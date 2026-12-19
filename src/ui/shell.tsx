"use client";
import { T } from "@/ui/i18n";

import { createContext, useContext, useEffect, useState, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Trophy, FolderPlus } from "lucide-react";
import { useForm, send, Modal } from "./fields";
import { categories, statuses, types, sorts } from "@/lib/options";
import { Language, translate } from "./i18n";
import Notifications from "./notifications";
import { Create } from "./projects";
const Demo = createContext<any>({});
export const useDemo = () => useContext(Demo);
export function Shell({
  children,
  user,
  notes: initialNotes,
  demo,
  canManage,
  deskIds,
}: any) {
  const [notes, setNotes] = useState<any[]>(initialNotes);
  const path = usePathname();
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      document.documentElement.style.setProperty(
        "--header-height",
        entry.borderBoxSize[0].blockSize + "px",
      );
    });
    if (header.current) observer.observe(header.current);
    return () => observer.disconnect();
  }, []);
  const [menu, open] = useState("");
  const [tab, index] = useState(0);
  const { v, field, multi, run, alert, change } = useForm({
    theme: "Dark",
    density: "Comfortable",
    sort: "Default",
    lang: "EN",
    date: "DD/MM/YYYY",
    reminder: "1",
    timezone: "Asia/Ho_Chi_Minh",
    Competition: true,
    Team: true,
    Deadline: true,
    Project: true,
    size: 100,
    accent: "#99bcff",
    tags: true,
    ...user?.settings,
  });
  const vi = v.lang === "VI",
    t = (s: string) => translate(s, vi);
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    const refresh = () =>
      fetch("/api/notifications", {
        signal: controller.signal,
        cache: "no-store",
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((rows) => {
          if (rows) setNotes(rows);
        })
        .catch(() => {});
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
    };
  }, [user, menu === "notes", path]);
  useEffect(() => {
    function outside(e: MouseEvent) {
      if (!(e.target as Element).closest(".controls"))
        open((x) => (["account", "notes"].includes(x) ? "" : x));
    }
    document.addEventListener("click", outside);
    return () => document.removeEventListener("click", outside);
  }, []);
  useEffect(() => {
    const root = document.documentElement,
      media = matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      root.className =
        (v.theme === "Light" || (v.theme === "System" && !media.matches)
          ? "light"
          : "dark") +
        (v.reduce ? " reduce" : "") +
        (v.tags ? "" : " hide-tags") +
        (v.density === "Compact" ? " dense" : "");
    }
    sync();
    media.addEventListener("change", sync);
    root.lang = vi ? "vi" : "en";
    root.style.setProperty("--accent", v.accent);
    root.style.setProperty("--head", v.header || "");
    root.style.setProperty(
      "--headText",
      v.header
        ? parseInt(v.header.slice(1, 3), 16) * 0.299 +
            parseInt(v.header.slice(3, 5), 16) * 0.587 +
            parseInt(v.header.slice(5), 16) * 0.114 >
          150
          ? "#151923"
          : "white"
        : "",
    );
    root.style.setProperty("--size", (14 * Number(v.size)) / 100 + "px");
    return () => media.removeEventListener("change", sync);
  }, [v, vi]);
  useEffect(() => {
    open("");
  }, [path]);
  useEffect(() => {
    if (!user?.settings?.lang && localStorage.lang === "vi")
      change("lang", "VI");
  }, [user]);
  const [selected, setSelected] = useState("");
  useEffect(() => {
    setSelected(
      path.match(
        /^\/(?:competition|c|organizer\/competitions)\/([^/]+)/,
      )?.[1] ??
        (path === "/organizer/judge-desk"
          ? new URLSearchParams(location.search).get("competitionId") ||
            deskIds[0]
          : ""),
    );
  }, [path, deskIds]);
  const role = user?.role === "ORGANIZER" ? "Organizer" : "Student";
  return (
    <Language.Provider value={vi}>
      <Demo.Provider value={{ vi, role, user, demo, t }}>
        <div>
          <header className="platform-header" ref={header}>
            <Link className="logo row" href="/">
              <svg
                viewBox="0 0 48 36"
                width="46"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M3 32 15 3 45 12Q31 35 3 32Z M15 3 10 31M15 3 18 30M15 3 26 27M15 3 34 23M15 3 40 17" />
              </svg>
              <span>
                hustly
                <br />
                <b className="font-light">space</b>
              </span>
            </Link>
            <nav>
              {[
                ["/", vi ? "Trang chủ" : "Home"],
                ["/projects", vi ? "Dự án" : "Projects"],
                ["/your-activities", vi ? "Hoạt động" : "Your Activities"],
              ].map(([url, label]) => (
                <Link
                  className={path === url ? "active" : ""}
                  href={url}
                  key={url}
                >
                  {label}
                </Link>
              ))}
              {deskIds.length > 0 && (
                <Link href="/organizer/judge-desk">{t("Judge Desk")}</Link>
              )}
            </nav>
            <div className="row controls">
              {selected && deskIds.includes(selected) && (
                <div className="switch-role">
                  <Link
                    aria-current={
                      path.startsWith("/organizer/") ? "page" : undefined
                    }
                    href={"/organizer/judge-desk?competitionId=" + selected}
                  >
                    {vi ? "BTC" : "Host"}
                  </Link>
                  <Link
                    aria-current={
                      !path.startsWith("/organizer/") ? "page" : undefined
                    }
                    href={"/competition/" + selected + "/pool?tab=rounds"}
                  >
                    {vi ? "Thí sinh" : "Student"}
                  </Link>
                </div>
              )}
              {user && (
                <Link className="host-btn row" href="/create-competition">
                  <Trophy size={16} />
                  {t("Post a competition")}
                </Link>
              )}
              <button className="white-btn row" onClick={() => open("create")}>
                <FolderPlus size={16} />
                {t("Create Project")}
              </button>
              {user ? (
                <button
                  aria-label={t("Notifications")}
                  className="bell"
                  onClick={() => open(menu === "notes" ? "" : "notes")}
                >
                  <Bell size={20} />
                  {notes.some((n) => !n.read) && (
                    <b>{notes.filter((n) => !n.read).length}</b>
                  )}
                </button>
              ) : (
                <>
                  <a href="/auth/login">{t("Login")}</a>
                  <a className="btn" href="/auth/signup">
                    {t("Sign up")}
                  </a>
                </>
              )}
              <button
                aria-label="EN/VI"
                className="lang"
                onClick={() => {
                  const lang = vi ? "EN" : "VI";
                  localStorage.lang = lang.toLowerCase();
                  change("lang", lang);
                  if (user) send("settings", { ...v, lang }, "PATCH").catch(() => {});
                }}
              >
                {vi ? "VI / EN" : "EN / VI"}
              </button>
              {user && (
                <button
                  className="avatar"
                  aria-label={t("Avatar menu")}
                  onClick={() => open(menu === "account" ? "" : "account")}
                >
                  {user.profile.avatar ? (
                    <img alt="" src={user.profile.avatar} />
                  ) : (
                    user.name[0]
                  )}
                </button>
              )}
              {menu === "account" && (
                <section className="popover stack panel">
                  <a href={"/user/" + user.id}>
                    {vi ? "Hồ sơ của bạn" : "Profile"}
                  </a>
                  <a href="/your-activities">
                    {vi ? "Hoạt động của bạn" : "Your Activities"}
                  </a>
                  {canManage && (
                    <>
                      <a href="/organizer">{t("Organizer Dashboard")}</a>
                      <a href="/organizer/judge-desk">{t("Judge Desk")}</a>
                    </>
                  )}
                  <button
                    onClick={() => {
                      index(0);
                      open("settings");
                    }}
                  >
                    <T s={"Settings"} />
                  </button>
                  <button
                    onClick={() =>
                      run(async () => {
                        await send("auth/logout");
                        location.assign("/");
                      })
                    }
                  >
                    <T s={"Log out"} />
                  </button>
                  {alert}
                </section>
              )}
              {menu === "notes" && (
                <Notifications
                  notes={notes}
                  setNotes={setNotes}
                  settings={() => {
                    index(2);
                    open("settings");
                  }}
                />
              )}
            </div>
          </header>
          {menu === "create" &&
            (user ? (
              <Create close={() => open("")} />
            ) : (
              <Modal close={() => open("")}>
                <a
                  className="white-btn"
                  href="/auth/login?callbackUrl=/projects%3Fcreate%3D1"
                >
                  {t("Login to create a project")}
                </a>
              </Modal>
            ))}
          {menu === "settings" && (
            <Modal
              close={() => {
                location.reload();
              }}
            >
              <h1>
                <T s={"Settings"} />
              </h1>
              <Tabs
                names={[
                  "Appearance",
                  "Home feed",
                  "Notifications",
                  "Language & region",
                ]}
                index={tab}
                onChange={index}
              />
              {tab === 0 && (
                <>
                  {field("theme", "Theme", ["Light", "Dark", "System"])}
                  {field("accent", "Accent color", "color")}
                  {field("header", "Header background", "color")}
                  {field("size", "Font size (%)", "number", {
                    min: 75,
                    max: 150,
                  })}
                  {field("density", "Card density", ["Comfortable", "Compact"])}
                  {field("tags", "Show tags on cards", "checkbox")}
                  {field("reduce", "Reduce motion", "checkbox")}
                </>
              )}
              {tab === 1 && (
                <>
                  {multi(
                    "categories",
                    "Preferred categories",
                    Object.keys(categories),
                  )}
                  {multi("statuses", "Status", statuses)}
                  {multi("types", "Type", types)}
                  {field("sort", "Default sort", sorts)}
                  {field("open", "Only show open competitions", "checkbox")}
                </>
              )}
              {tab === 2 && (
                <>
                  {["Competition", "Team", "Project", "Deadline"].map((k) => (
                    <div className="row" key={k}>
                      <T s={k} />
                      {field(k, "In-app", "checkbox")}
                      {field(k + "Email", "Email", "checkbox")}
                    </div>
                  ))}
                  {field("reminder", "Deadline reminder (days)", [
                    "1",
                    "3",
                    "7",
                  ])}
                  {field("quiet", "Quiet hours from", "time")}
                  {field("until", "Until", "time")}
                </>
              )}
              {tab === 3 && (
                <>
                  {field("lang", "Language", ["EN", "VI"])}
                  {field(
                    "timezone",
                    "Timezone",
                    Array.from(
                      new Set([
                        "Asia/Ho_Chi_Minh",
                        "UTC",
                        ...Intl.supportedValuesOf("timeZone"),
                      ]),
                    ),
                  )}
                  {field("date", "Date format", ["DD/MM/YYYY", "MM/DD/YYYY"])}
                </>
              )}
              {alert}
              <button
                className="btn"
                onClick={() =>
                  run(async () => {
                    await send("settings", v, "PATCH");
                    location.reload();
                  })
                }
              >
                <T s={"Save settings"} />
              </button>
            </Modal>
          )}
          {children}
          <footer className="row flex-wrap">
            {[
              ["/welcome", "Welcome"],
              ["/", "Discover"],
              ["/projects", "Projects"],
              ["/your-activities", "Your Activities"],
              ["/create-competition", "Post a competition"],
            ].map(([path, x]) => (
              <a key={path} href={path}>
                {t(x)}
              </a>
            ))}
            <span className="ml-auto">© 2026 hustly.space</span>
          </footer>
        </div>
      </Demo.Provider>
    </Language.Provider>
  );
}
export function Tabs({
  names,
  index,
  onChange,
}: {
  names: string[];
  index: number;
  onChange: (i: number) => void;
}) {
  const { vi } = useDemo();
  const current = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const button = current.current;
    if (!button) return;
    const bar = button.parentElement!;
    if (bar.scrollWidth <= bar.clientWidth) return;
    const reduced =
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.classList.contains("reduce");
    // Only scroll the tab strip, including when the page is already scrolled.
    const options = {
      inline: "nearest",
      block: "nearest",
      behavior: reduced ? "auto" : "smooth",
      container: "nearest",
    } as const;
    button.scrollIntoView(options);
  }, [index, vi]);
  return (
    <nav className="tabs">
      {names.map((name, i) => (
        <button
          key={name}
          ref={i === index ? current : null}
          aria-current={i === index ? "page" : undefined}
          className={i === index ? "active" : ""}
          onClick={() => onChange(i)}
        >
          {translate(name, vi)}
        </button>
      ))}
    </nav>
  );
}
