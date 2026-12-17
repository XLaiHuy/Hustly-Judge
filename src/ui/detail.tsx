"use client";
import { T } from "@/ui/i18n";

import Link from "next/link";
import { useDemo } from "./shell";
import { useState } from "react";
import { CalendarDays, MapPin, ArrowUpRight } from "lucide-react";
import { features } from "@/features/registry";
import type { Item } from "@/lib/db";
import { Tabs } from "./shell";
import { Poster, date } from "./poster";

export default function Detail({ item }: { item: Item }) {
  const [tab, change] = useState(0);
  const { user, t } = useDemo();
  const info = item.info as any,
    apply = "/competition/" + item.id + "/apply";
  const rounds = (
    <div className="stack">
      {item.rounds.map((r) => (
        <div key={r.id} className="panel row justify-between">
          <b>
            ●　
            <T s={r.name} />
          </b>
          <p>
            {r.description} · <T s={r.rules} />
          </p>
          {date(r.deadline, user?.settings)}
        </div>
      ))}
    </div>
  );
  const closed =
    item.status !== "Open" || +new Date(item.deadline) <= Date.now();
  const actions = (
    <>
      <div className="panel stack">
        <h3>
          <T
            s={
              closed
                ? "Applications closed"
                : "Registration · Closes " + date(item.deadline, user?.settings)
            }
          />
        </h3>
        <div className="row">
          {closed ? (
            <button disabled className="btn">
              <T s={"Register"} />
            </button>
          ) : info.external ? (
            <a
              className="btn"
              target="_blank"
              rel="noopener"
              href={info.external}
            >
              <T s={"Register ↗"} />
            </a>
          ) : (
            <a
              className="btn"
              href={user ? apply : "/auth/login?callbackUrl=" + apply}
            >
              <T s={"Register"} />
            </a>
          )}
          <Link className="btn alt" href={"/competition/" + item.id + "/pool"}>
            <T s={"Find teammates"} />
          </Link>
        </div>
      </div>
    </>
  );
  return (
    <article className="stack detail">
      <div className="row">
        <span className={"status " + item.status}>
          <T s={item.status} />
        </span>
        <span className="buddy">
          <T s={info.external ? "External link ↗" : "🟣 hustly buddy"} />
        </span>
      </div>
      <Poster item={item} />
      <Link className="row" href={"/c/" + item.id}>
        <h1>{item.title}</h1>
        <ArrowUpRight />
      </Link>
      <p>
        <T s={"Hosted by"} /> {item.host}
      </p>
      <div className="row">
        <CalendarDays size={18} /> <T s={"Registration deadline ·"} />{" "}
        {date(item.deadline, user?.settings)}
      </div>
      <div className="row">
        <MapPin size={18} />
        <T s={item.location} /> · <T s={item.audience} />
      </div>
      {actions}
      {features.map((f) => (
        <f.Banner key={f.key} competitionId={item.id} />
      ))}
      <Tabs
        names={["Overview", "Rounds", "Prizes", "Organizers", "Updates"]}
        index={tab}
        onChange={change}
      />
      {
        [
          <div key="overview">
            <h2>
              <T s={"About this competition"} />
            </h2>
            <p>{item.description}</p>
            <p>
              <T s={info.format} /> · <T s={info.sub} />
            </p>
            <p>
              {info.start && t("Event ·") + " " + info.start + " – " + info.end}{" "}
              {info.min &&
                " " + t("· Team size") + " " + info.min + "–" + info.max}
            </p>
            {["web", "facebook", "instagram", "booklet"].map(
              (k) =>
                info[k] && (
                  <a className="chip" key={k} href={info[k]}>
                    <T s={k} />
                  </a>
                ),
            )}
          </div>,
          rounds,
          info.prizes?.map((p: any, i: number) => (
            <p key={i}>
              {p.title} · {p.description}
            </p>
          )) || item.prize,
          <div key="org">
            {item.host} · <T s={item.hostType} />
            {info.contacts?.map((x: any, i: number) => (
              <a key={i} className="block" href={x.socialUrl || undefined}>
                {x.avatar && (
                  <img
                    alt=""
                    className="w-10 h-10 rounded-full object-cover"
                    src={x.avatar}
                  />
                )}
                {x.name} · {x.role}
              </a>
            ))}
          </div>,
          <Link key="updates" href={"/competition/" + item.id + "/pool#2"}>
            <T s={"View announcements"} />
          </Link>,
        ][tab]
      }
    </article>
  );
}
