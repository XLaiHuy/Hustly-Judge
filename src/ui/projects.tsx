"use client";
import { T } from "@/ui/i18n";

import { useState } from "react";
import { useForm, Modal, send } from "./fields";
import { Repeater } from "./wizard";
import { Upload } from "./apply";
import { useDemo } from "./shell";
import { projectTypes, durations, vacancies } from "@/lib/projects";
export function Create({ close }: any) {
  const { t } = useDemo();
  const form = useForm({
    privacy: "Public",
    recruiting: "Open now",
    roles: [{ needed: 1 }],
  });
  const { v, field, change, run, alert, busy } = form;
  const [step, next] = useState(0);
  return (
    <Modal close={close}>
      <h1>
        {step
          ? "2 / 2 · " + t("Recruiting")
          : "1 / 2 · " + t("About your project")}
      </h1>
      {!step ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            next(1);
          }}
        >
          {field("title", "Title*")}
          {field("description", "Description*", "textarea", {
            maxLength: 1000,
          })}
          <p>{v.description?.length || 0}/1000</p>
          <div className="pairs">
            {field("type", "Project type*", projectTypes)}
            {field("duration", "Duration*", durations)}
            {field("privacy", "Privacy*", ["Public", "Private"])}
            {field("recruiting", "Recruitment*", ["Open now", "Not yet"])}
          </div>
          <Upload
            label="Cover image (1:1)"
            accept="image/png,image/jpeg,image/webp"
            onChange={(x: string) => change("cover", x)}
          />
          {field("links", "Related links (one per line)", "textarea")}
          <button className="btn">
            <T s={"Next"} />
          </button>
        </form>
      ) : (
        <>
          <Repeater
            k="roles"
            title="Role"
            fields={{
              title: "Role title",
              needed: "Needed count",
              skills: "Required skills",
              description: "Description",
            }}
            form={form}
            initial={{ needed: 1 }}
          />
          {alert}
          <button onClick={() => next(0)}>
            <T s={"Back"} />
          </button>
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              run(async () => {
                if (!v.roles.length) throw Error("Add a role");
                const p = await send("projects", v);
                location.assign("/projects/" + p.id);
              })
            }
          >
            <T s={"Create Project"} />
          </button>
        </>
      )}
    </Modal>
  );
}
import {
  LayoutGrid,
  Rows3,
  List,
  Search,
  Layers,
  Users,
  Briefcase,
} from "lucide-react";
function ImageTile({ p }: any) {
  return p.info.cover ? (
    <img className="project-tile" alt="" src={p.info.cover} />
  ) : (
    <span className="project-tile">{p.title.slice(0, 2)}</span>
  );
}
function ApplyRole({ p, close }: any) {
  const { t } = useDemo(),
    { v, change, field, alert, run, busy } = useForm();
  return (
    <Modal close={close}>
      <h2>
        {t("Apply for role")} · {p.title}
      </h2>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            await send("projects/" + p.id + "/apply", v);
            location.reload();
          });
        }}
      >
        <label>
          {t("Role")}
          <select
            required
            value={v.roleId || ""}
            onChange={(e) => change("roleId", e.target.value)}
          >
            <option value="">{t("Select…")}</option>
            {p.roles
              .filter(
                (r: any) =>
                  r.needed > r._count.applications && !r.applications.length,
              )
              .map((r: any) => (
                <option key={r.id} value={r.id}>
                  {r.title} · {r.needed - r._count.applications}
                </option>
              ))}
          </select>
        </label>
        {v.roleId && (
          <p>{p.roles.find((r: any) => r.id === v.roleId)?.description}</p>
        )}
        {field("message", "Message*", "textarea", { maxLength: 1000 })}
        {alert}
        <button className="white-btn" disabled={busy}>
          {t("Send application")}
        </button>
      </form>
    </Modal>
  );
}
function ProjectCard({ p, apply, follow }: any) {
  const { t, user } = useDemo();
  const available = vacancies(p),
    members = p.roles.reduce(
      (n: number, r: any) => n + r._count.applications,
      1,
    ),
    capacity = p.roles.reduce((n: number, r: any) => n + r.needed, 1);
  const url = "/projects/" + p.id;
  const canApply = p.roles.some(
    (r: any) => r.needed > r._count.applications && !r.applications.length,
  );
  return (
    <article className="panel project-card">
      <a href={url}>
        <ImageTile p={p} />
      </a>
      <div className="stack">
        <div className="row flex-wrap">
          <a href={url}>
            <h2>{p.title}</h2>
          </a>
          <small className="type-tag">{t(p.info.type)}</small>
        </div>
        <a className="creator" href={"/user/" + p.ownerId}>
          {p.owner.name}
        </a>
        <p className="summary">{p.description}</p>
        {p.roles
          .filter((r: any) => r.applications.length)
          .map((r: any) => (
            <small key={r.id}>
              {t("Applied")} · {r.title} · {t(r.applications[0].status)}
            </small>
          ))}
        <div className="row flex-wrap">
          <span className={"status " + p.status}>
            {t(p.status === "Completed" ? "Finished" : "Active")}
          </span>
          <span className={"status " + (available ? "Upcoming" : "Closed")}>
            {available ? t("Open") : t("Closed")}
          </span>
          <small>{t(p.info.duration)}</small>
        </div>
        <div>
          <progress max={capacity} value={members} />
          <p>
            {members}/{capacity} {t("members")} • {p._count.followers}{" "}
            {t("followers")}
          </p>
        </div>
      </div>
      {p.ownerId === user?.id ? (
        <a className="btn alt" href={url}>
          {t("Manage")}
        </a>
      ) : available ? (
        canApply ? (
          <button className="white-btn" onClick={() => apply(p)}>
            {t("Apply")}
          </button>
        ) : (
          <a href={url} className="btn alt">
            {t("Applied")}
          </a>
        )
      ) : (
        <button
          className="btn alt"
          aria-pressed={!!p.followers.length}
          onClick={() => follow(p)}
        >
          {p.followers.length ? t("Following") : t("Follow")}
        </button>
      )}
    </article>
  );
}
export default function Projects({ projects, create }: any) {
  const { t, user } = useDemo(),
    [modal, open] = useState<any>(create ? "create" : null),
    [list, set] = useState<any[]>(projects);
  const { v, change, run, alert } = useForm({
    view: "Detailed",
    sort: "Newest",
  });
  const ranked = [...list].sort(
    (a, b) => b._count.followers - a._count.followers,
  );
  const totalRoles = list.reduce(
    (n, p) =>
      n +
      (vacancies(p)
        ? p.roles.filter((r: any) => r.needed > r._count.applications).length
        : 0),
    0,
  );
  const stats = [
    [
      "Active projects",
      list.filter((x) => x.status === "Active").length,
      Layers,
    ],
    ["Open roles right now", totalRoles, Briefcase],
    ["Teams still forming", list.filter(vacancies).length, Users],
  ] as const;
  const close = () => {
    open(null);
    if (create) history.replaceState(null, "", "/projects");
  };
  const auth = () => location.assign("/auth/login?callbackUrl=/projects");
  function follow(p: any) {
    if (!user) return auth();
    run(async () => {
      const data = await send("projects/" + p.id + "/follow", {
        following: !p.followers.length,
      });
      set((rows) =>
        rows.map((x) =>
          x.id !== p.id
            ? x
            : {
                ...x,
                followers: data.following ? [user.id] : [],
                _count: { followers: data.count },
              },
        ),
      );
    });
  }
  function select(k: string, label: string, values: string[]) {
    return (
      <select
        aria-label={t(label)}
        value={v[k] || ""}
        onChange={(e) => change(k, e.target.value)}
      >
        {k !== "sort" && <option value="">{t(label)}</option>}
        {values.map((x) => (
          <option key={x} value={x}>
            {t(x)}
          </option>
        ))}
      </select>
    );
  }
  function matches(p: any, skip = "") {
    return (
      (p.title + " " + p.description)
        .toLowerCase()
        .includes(v.search?.toLowerCase() || "") &&
      (!v.type || p.info.type === v.type) &&
      (!v.duration || p.info.duration === v.duration) &&
      (skip === "status" || !v.status || p.status === v.status) &&
      (skip === "recruiting" ||
        !v.recruiting ||
        (v.recruiting === "Open") === !!vacancies(p))
    );
  }
  const rows = list
    .filter((x) => matches(x))
    .sort((a, b) =>
      v.sort === "Most open roles" ? vacancies(b) - vacancies(a) : 0,
    );
  function pills(k: string, label: string, opts: string[]) {
    return (
      <fieldset>
        <legend>{t(label)}</legend>
        {opts.map((o) => (
          <button
            key={o}
            className={"chip " + (v[k] === o ? "chosen" : "")}
            aria-pressed={v[k] === o}
            onClick={() => change(k, v[k] === o ? "" : o)}
          >
            {t(o === "Completed" ? "Finished" : o)}{" "}
            <b>
              {
                list.filter(
                  (p) =>
                    matches(p, k) &&
                    (k === "status"
                      ? p.status === o
                      : !!vacancies(p) === (o === "Open")),
                ).length
              }
            </b>
          </button>
        ))}
      </fieldset>
    );
  }
  function trending(all = false) {
    return ranked.slice(0, all ? undefined : 4).map((p) => (
      <a key={p.id} className="row" href={"/projects/" + p.id}>
        <ImageTile p={p} />
        <div>
          <h4>{p.title}</h4>
          <p>
            {p._count.followers} {t("followers")}
          </p>
        </div>
      </a>
    ));
  }
  return (
    <main className="wrap wide stack projects">
      <h1>{t("Projects")}</h1>
      <div className="metrics-project">
        {stats.map(([label, n, Icon]) => (
          <div className="row panel" key={label}>
            <Icon />
            <div>
              <h1>{n}</h1>
              <span>{t(label)}</span>
            </div>
          </div>
        ))}
      </div>
      <section className="panel project-tools">
        <label>
          <Search size={17} />
          <input
            aria-label={t("Search projects")}
            placeholder={t("Search projects") + "..."}
            value={v.search || ""}
            onChange={(e) => change("search", e.target.value)}
          />
        </label>
        {select("type", "All types", projectTypes)}
        {pills("recruiting", "Recruitment", ["Open", "Closed"])}
        {pills("status", "Status", ["Active", "Completed"])}
        {select("duration", "All durations", durations)}
      </section>
      <div className="project-body">
        <section className="stack">
          <div className="row panel project-cta">
            <div className="grow">
              <h2>{t("Have an idea? Start a project.")}</h2>
              <p>
                {t(
                  "Choose the roles you need and invite people from anywhere.",
                )}
              </p>
            </div>
            <button className="white-btn" onClick={() => open("create")}>
              {t("Create Project")} →
            </button>
          </div>
          <div className="row project-bar flex-wrap">
            <span className="grow">
              {t("Showing")} {rows.length ? "1–" + rows.length : 0} {t("of")}{" "}
              {list.length} {t("projects")}
            </span>
            {(["Detailed", "Compact", "Grid"] as const).map((x, i) => {
              const Icon = [Rows3, List, LayoutGrid][i];
              return (
                <button
                  key={x}
                  className="row"
                  aria-pressed={v.view === x}
                  onClick={() => change("view", x)}
                >
                  <Icon size={14} />
                  {t(x)}
                </button>
              );
            })}
            {select("sort", "Sort", ["Newest", "Most open roles"])}
          </div>
          {alert}
          <div className={"stack project-list " + v.view}>
            {rows.map((p) => (
              <ProjectCard
                p={p}
                key={p.id}
                apply={user ? open : auth}
                follow={follow}
              />
            ))}
            {!rows.length && <p>{t("No projects found.")}</p>}
          </div>
        </section>
        <aside className="panel rail">
          <h3>🔥 {t("Trending projects")}</h3>
          {trending()}
          <button className="more" onClick={() => open("trending")}>
            {t("See more")} →
          </button>
        </aside>
      </div>
      {modal === "create" ? (
        user ? (
          <Create close={close} />
        ) : (
          <Modal close={close}>
            <a
              className="white-btn"
              href="/auth/login?callbackUrl=/projects%3Fcreate%3D1"
            >
              {t("Login to create a project")}
            </a>
          </Modal>
        )
      ) : modal === "trending" ? (
        <Modal close={close}>
          <h2>🔥 {t("Trending projects")}</h2>
          <div className="rail">{trending(true)}</div>
        </Modal>
      ) : (
        modal && <ApplyRole p={modal} close={close} />
      )}
    </main>
  );
}
export function Project({ p, owner }: any) {
  const { user, t } = useDemo();
  const { v, field, run, alert } = useForm({
    status: p.status,
    recruiting: p.info.recruiting,
  });
  const act = (data: any) =>
    run(async () => {
      await send("projects", { id: p.id, ...data }, "PATCH");
      location.reload();
    });
  return (
    <main className="wrap stack">
      <a href="/projects">
        <T s={"← Projects"} />
      </a>
      {p.info.cover && (
        <img
          src={p.info.cover}
          className="w-60 aspect-square object-cover rounded-xl"
          alt=""
        />
      )}
      <h1>{p.title}</h1>
      <a href={"/user/" + p.ownerId}>{p.owner.name}</a>
      <p>{p.description}</p>
      {t(p.info.type)} · {t(p.info.duration)} · {t(p.info.privacy)} ·{" "}
      {t(p.status === "Completed" ? "Finished" : p.status)}
      {p.info.links
        .split(/\s+/)
        .filter(Boolean)
        .map((x: string) => (
          <a key={x} href={x}>
            {x}
          </a>
        ))}
      {owner && (
        <div className="pairs">
          {field("status", "Status", ["Active", "Completed"])}
          {field("recruiting", "Recruitment", ["Open now", "Not yet"])}
          <button
            className="btn"
            onClick={() => act({ ...v, action: "status" })}
          >
            <T s={"Save changes"} />
          </button>
        </div>
      )}
      {alert}
      {p.roles.map((r: any) => (
        <section className="panel stack" key={r.id}>
          <h2>
            {r.title} · {r.left} <T s={"spots"} />
          </h2>
          {r.skills}
          <p>{r.description}</p>
          {!owner &&
            !r.applications.length &&
            r.left > 0 &&
            p.status === "Active" &&
            p.info.recruiting === "Open now" &&
            (user ? (
              <>
                {field(r.id, "Message", "textarea")}
                <button
                  className="btn"
                  onClick={() =>
                    act({ action: "apply", roleId: r.id, message: v[r.id] })
                  }
                >
                  <T s={"Apply for role"} />
                </button>
              </>
            ) : (
              <a href={"/auth/login?callbackUrl=/projects/" + p.id}>
                <T s={"Login to apply"} />
              </a>
            ))}
          {r.applications.map((a: any) => (
            <div className="stack" key={a.id}>
              <a href={"/user/" + a.userId}>
                {a.user.name} · {t(a.status)}
              </a>
              {a.message}
              {owner && a.status === "PENDING" && (
                <div className="row">
                  {["Accept", "Reject"].map((x) => (
                    <button
                      key={x}
                      className="btn"
                      onClick={() =>
                        act({
                          action: x === "Accept" ? "ACCEPTED" : "REJECTED",
                          roleId: r.id,
                          applicationId: a.id,
                        })
                      }
                    >
                      {t(x)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
