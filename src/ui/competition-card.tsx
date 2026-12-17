"use client";
import { CalendarDays, Globe, Users } from "lucide-react";
import { useDemo } from "./shell";
import { Poster, date, days } from "./poster";
import { features } from "@/features/registry";
import type { Item } from "@/lib/db";
export function Remaining({ item }: { item: Item }) {
  const { vi } = useDemo(),
    n = Math.max(0, days(item));
  return (
    <strong className="remaining" suppressHydrationWarning>
      • {vi ? "Còn " + n + " ngày" : n + " days to apply"}
    </strong>
  );
}
export function traffic(c: Item) {
  return c.views + c._count.matches * 100;
}
export function Stats({ item }: { item: Item }) {
  const { vi } = useDemo();
  return (
    <>
      {item.views >= 1000
        ? Math.floor(item.views / 100) / 10 + "K"
        : item.views}{" "}
      {vi ? "lượt xem" : "views"} • {item._count.matches}{" "}
      {vi ? "đang ghép đội" : "matching"}
    </>
  );
}
export function CompetitionCard({
  item,
  href,
  modal,
  children,
}: {
  item: Item;
  href?: string;
  modal?: boolean;
  children?: React.ReactNode;
}) {
  const { user, t, vi } = useDemo(),
    info = item.info as any,
    format = (d: Date) => date(d, user?.settings);
  const finish = info.end || item.rounds.at(-1)?.deadline || item.deadline;
  const start =
    info.start ||
    info.appStart ||
    item.rounds.find((r) => r.start)?.start ||
    item.createdAt;
  const min = info.min || 1,
    max = info.max || 5,
    count = item.teams.reduce((n, x) => n + Math.max(1, x._count.members), 0);
  return (
    <article className="feed-card">
      <a
        href={href || "/?c=" + item.id}
        className="panel card row"
        onClick={(e) => {
          if (modal && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
            e.preventDefault();
            history.pushState(null, "", "/?c=" + item.id);
          }
        }}
      >
        <Poster item={item} />
        <div className="min-w-0 grow">
          <div className="row">
            <h2 className="grow">{item.title}</h2>
            <span className={"status " + item.status}>{t(item.status)}</span>
          </div>
          <p>{item.host}</p>
          <div className="row meta flex-wrap">
            {item.status === "Open" && <Remaining item={item} />}
            <span>
              <Globe />
              {t(item.location)}
            </span>
            <span>
              <CalendarDays />
              {format(start)} – {format(finish)}
            </span>
            <span>
              <Users />
              {count} {vi ? "người tham gia" : "participants"}
            </span>
            <span>
              {max == 1
                ? t("Individual")
                : vi
                  ? "Đội " + min + "-" + max + " người"
                  : "Team of " + min + "-" + max}
            </span>
          </div>
          <div className="row tags">
            <span className="buddy">
              {info.external ? t("External link") + " ↗" : "🟣 hustly buddy"}
            </span>
            <span>{t(item.type)}</span>
            <span>{t(item.category)}</span>
            <span>{t(item.audience)}</span>
          </div>
          {children}
        </div>
      </a>
      <div className="card-links">
        {features.map((f) => (
          <f.Banner key={f.key} competitionId={item.id} />
        ))}
      </div>
    </article>
  );
}
