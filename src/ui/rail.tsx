"use client";
import { useState } from "react";
import { Poster, date } from "./poster";
import { Remaining, Stats, traffic } from "./competition-card";
import { useDemo } from "./shell";
import { Modal } from "./fields";
import { checklist, profileFields, strength } from "@/lib/options";
import type { Item } from "@/lib/db";
function Completion({ portfolio }: any) {
  const { user, t, vi } = useDemo();
  const p = { ...user.profile, name: user.name };
  if (portfolio?.projects.length || portfolio?.applications.length)
    p.projects = "yes";
  if (portfolio?.teams.length || portfolio?.hosted.length)
    p.competitions = "yes";
  const missing = checklist.filter((k) => !p[k]?.length),
    url = "/user/" + user.id;
  return (
    <section className="panel rail completion">
      <h3>✨ {t("Profile strength")}</h3>
      <div className="row justify-between">
        <strong>{strength(p)}%</strong>
        <p>
          {vi ? "Đã xong" : "Completed"} {12 - missing.length}/12
        </p>
      </div>
      <div className="meter">
        {checklist.map((k, i) => (
          <i key={k} className={i < 12 - missing.length ? "filled" : ""} />
        ))}
      </div>
      {missing.slice(0, 2).map((k) => (
        <a key={k} href={url + "?edit=1"}>
          +{" "}
          {k === "projects"
            ? t("Add a project")
            : k === "competitions"
              ? t("Add a competition you joined or hosted")
              : t("Add") +
                " " +
                t(profileFields[k as keyof typeof profileFields]).toLowerCase()}
        </a>
      ))}
      <a className="white-btn" href={url}>
        {t("Complete profile")} →
      </a>
    </section>
  );
}
export default function Rail({
  items,
  portfolio,
}: {
  items: Item[];
  portfolio: any;
}) {
  const [panel, open] = useState(-1),
    { vi, t, user } = useDemo();
  const groups = [
    [...items].sort((a, b) => traffic(b) - traffic(a)),
    items
      .filter((x) => x.status === "Open")
      .sort((a, b) => +a.deadline - +b.deadline),
  ];
  function rows(i: number, all = false) {
    return groups[i].slice(0, all ? undefined : i ? 3 : 4).map((item, j) => (
      <a key={item.id} className="row" href={"/c/" + item.id}>
        {all && !i && <strong>{["🥇", "🥈", "🥉"][j] || "#" + (j + 1)}</strong>}
        <Poster item={item} />
        <div className="min-w-0">
          <h4 className={all ? "" : "truncate"}>{item.title}</h4>
          <p>
            {i ? (
              <>
                {t("Closes")} {date(item.deadline, user?.settings)}{" "}
                <Remaining item={item} />
              </>
            ) : (
              <Stats item={item} />
            )}
          </p>
        </div>
      </a>
    ));
  }
  return (
    <aside>
      {[0, 1].map((i) => (
        <section key={i} className="panel rail">
          <h3>
            {i ? "⏰ " + t("Upcoming Deadlines") : "🔥 " + t("Trending Now")}
          </h3>
          {rows(i)}
          <button className="more" onClick={() => open(i)}>
            {t("See more")} →
          </button>
        </section>
      ))}
      {user && <Completion portfolio={portfolio} />}
      <section className="panel rail">
        <svg
          aria-hidden="true"
          className="rounded-xl mb-3"
          viewBox="0 0 280 128"
        >
          <defs>
            <linearGradient id="guide">
              <stop stopColor="#332375" />
              <stop offset="1" stopColor="#8654ec" />
            </linearGradient>
          </defs>
          <rect width="280" height="128" fill="url(#guide)" />
          <g fill="none" stroke="#d5b3ff" opacity=".45">
            {Array.from({ length: 12 }, (_, i) => (
              <ellipse
                key={i}
                cx="140"
                cy="64"
                rx="145"
                ry="31"
                transform={"rotate(" + i * 6 + " 140 64)"}
              />
            ))}
          </g>
          <g
            transform="translate(140 62) rotate(-9)"
            strokeWidth="5"
            strokeLinejoin="round"
          >
            <path
              fill="none"
              stroke="#ffd364"
              d="M-26 -21H-45Q-45 8 -20 9M26 -21H45Q45 8 20 9M0 14V35"
            />
            <path
              fill="#ffbf46"
              stroke="#ffe399"
              d="M-27 -30H27Q27 14 0 18Q-27 14 -27 -30M-16 38H16"
            />
            <path
              fill="#fffae3"
              d="M0 -23 4 -14 14 -13 7 -6 9 4 0 -1 -9 4 -7 -6 -14 -13 -4 -14Z"
            />
          </g>
        </svg>
        <h3>{t("Hackathon field guide")}</h3>
        <p>{t("Plan your first sprint and give a clear demo.")}</p>
        <button className="more" onClick={() => open(2)}>
          {t("Read more")} →
        </button>
      </section>
      <section className="panel rail">
        <h3>🔗 {t("Quick links")}</h3>
        <a className="block" href="/projects">
          {t("Projects")} →
        </a>
        <a className="block" href="/your-activities">
          {t("Your Activities")} →
        </a>
      </section>
      {panel >= 0 && (
        <Modal close={() => open(-1)}>
          <h2>
            {panel === 0
              ? "🔥 " + t("Trending competitions")
              : panel === 1
                ? "⏰ " + t("Upcoming Deadlines")
                : t("Hackathon field guide")}
          </h2>
          {panel === 0 && (
            <p>{t("Ranked by views and people looking for teammates.")}</p>
          )}
          {panel < 2 ? (
            <div className="rail">{rows(panel, true)}</div>
          ) : (
            <ol className="stack list-decimal pl-5">
              {(vi
                ? [
                    "Đọc tiêu chí chấm và chọn một vấn đề mà nhóm có thể minh họa trong hai phút.",
                    "Chia việc giữa thiết kế, lập trình và kiểm thử. Hoàn thành một luồng sử dụng trước khi thêm tính năng.",
                    "Tập trình bày bằng dữ liệu mẫu. Kiểm tra quyền xem đường dẫn và nộp sớm ít nhất 30 phút.",
                  ]
                : [
                    "Read the rubric. Pick a problem you can demonstrate in two minutes.",
                    "Split design, development and testing. Finish one complete user flow first.",
                    "Rehearse with sample data, verify link access and submit 30 minutes early.",
                  ]
              ).map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
          )}
        </Modal>
      )}
    </aside>
  );
}
