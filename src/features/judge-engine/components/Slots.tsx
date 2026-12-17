"use client";
import Link from "next/link";
import { poolUrl } from "../routes";
import type { Context } from "../../registry";

export function JudgeBanner({ competitionId }: Context) {
  return (
    <Link className="btn alt self-start" href={poolUrl(competitionId)}>
      Soi bài trước khi nộp →
    </Link>
  );
}

export function JudgePanel() {
  return (
    <Link className="panel" href="/organizer/judge-desk">
      Judge Desk · Barem & Quick-Pick 15s →
    </Link>
  );
}
