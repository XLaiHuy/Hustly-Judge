"use client";
import { useEffect, useRef, useId, type ReactNode } from "react";
import type { Rubric, PickList, Assessment } from "../contracts";
import { poolUrl } from "../routes";
import type { Probe } from "../webProbe";

export type Round = {
  id: string;
  name: string;
  competitionId: string;
  topN: number;
  categoryType: string;
  rubricJson: Rubric;
  quickPicksJson: PickList;
  quickPickToken?: string;
  allowedInputs: string[];
};
export type Entry = {
  id: string;
  teamName: string;
  title: string;
  rawText: string;
  demoUrl: string | null;
  repoUrl: string | null;
  webProbeJson: Probe | null;
  repoInspectJson: {
    status: string;
    readmeExcerpt?: string;
    topFiles?: string[];
  } | null;
  similarRefsJson: { teamName: string; content: string }[];
  triageReasons: string[];
  chunks: { pageNumber: number; chunkKey: string; content: string }[];
  review: {
    aiScoresJson: Assessment[];
    humanScoresJson: Record<string, number> | null;
    totalScore: number;
    humanFeedback: string | null;
    aiFeedback: string;
    decision: string;
    optInShowcase: boolean;
  };
};
export async function api<T>(
  path: string,
  data?: unknown,
  method = data ? "POST" : "GET",
): Promise<T> {
  const form = data instanceof FormData;
  const r = await fetch("/api/" + path, {
    method,
    cache: "no-store",
    headers: data && !form ? { "Content-Type": "application/json" } : {},
    body: form ? data : JSON.stringify(data),
  });
  const result = await r.json();
  if (!r.ok) throw Error(result.error || "Không thể thực hiện. Thử lại sau.");
  return result;
}
export function Modal({
  title,
  close,
  children,
  drawer = "",
  tools,
  subtitle,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  drawer?: string;
  tools?: ReactNode;
  subtitle?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={(drawer ? "drawer-backdrop" : "modal-backdrop") + " open"}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      onClose={close}
    >
      {drawer ? (
        <aside className={drawer} id="drawerEl">
          <div className="drawer-head">
            <div>
              <strong id={id} style={{ fontSize: 14 }}>
                {title}
              </strong>
              <div className="xs muted" id="drawerRole">
                {subtitle}
              </div>
            </div>
            <div className="row">
              {tools}
              <button className="btn btn-ghost btn-sm" onClick={close}>
                Đóng
              </button>
            </div>
          </div>
          {children}
        </aside>
      ) : (
        <div className="modal stack">
          <div className="between">
            <h2 id={id} style={{ margin: 0, fontSize: 17 }}>
              {title}
            </h2>
            <button className="btn btn-ghost btn-sm" onClick={close}>
              Đóng
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
export function probeLabel(p?: Probe | null) {
  if (!p) return "Chưa có link";
  if (!p.httpStatus)
    return p.status === "blocked_ssrf" ? "Đã chặn SSRF" : "Không thể kết nối";
  return p.httpStatus >= 400
    ? "HTTP " + p.httpStatus
    : p.isStaticShell
      ? "Trang ảnh tĩnh"
      : p.httpStatus + " OK · " + p.interactiveCount + " nút bấm thật";
}
type Tone = "ok" | "warn" | "err" | "blue" | "brand";
export function Tag({
  tone,
  children,
  id,
}: {
  tone?: Tone | "";
  children: ReactNode;
  id?: string;
}) {
  return (
    <span id={id} className={tone ? "badge badge-" + tone : "badge"}>
      {children}
    </span>
  );
}
export function errorText(e: unknown) {
  return e instanceof Error ? e.message : "Không thể kết nối";
}
export function JudgeHeader({
  competitionId,
  student = false,
  showDrawer,
  disabled = false,
}: {
  competitionId: string;
  student?: boolean;
  showDrawer: () => void;
  disabled?: boolean;
}) {
  const desk =
    "/organizer/judge-desk?competitionId=" + encodeURIComponent(competitionId);
  const pool = poolUrl(competitionId);
  return (
    <div className="header" role="banner">
      <div className="header-inner">
        <a href="/" className="brand">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M3 18L12 4L21 18H3Z"
              stroke="#f3f2f0"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M8.5 18L12 11.5L15.5 18"
              stroke="#d48266"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
          <span>hustly space</span>
        </a>
        <div className="nav" role="navigation">
          <a className="nav-link" href="/">
            Trang chủ
          </a>
          <a className="nav-link" href="/projects">
            Dự án
          </a>
          <a className="nav-link" href="/your-activities">
            Hoạt động
          </a>
          <a
            className="nav-link active"
            id="navTabName"
            href={student ? pool : desk}
          >
            {student ? "Pool" : "Bàn chấm thi"}
          </a>
        </div>
        <div className="row">
          <div className="segmented">
            <a
              className={"seg-btn" + (student ? "" : " active")}
              id="roleBtcBtn"
              href={desk}
            >
              BTC
            </a>
            <a
              className={"seg-btn" + (student ? " active" : "")}
              id="roleStuBtn"
              href={pool}
            >
              Thí sinh
            </a>
          </div>
          <button
            className="btn"
            id="openWorkbenchBtn"
            disabled={disabled}
            onClick={showDrawer}
          >
            Nhật ký quét &amp; MCP
          </button>
        </div>
      </div>
    </div>
  );
}
