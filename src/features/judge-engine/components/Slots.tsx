"use client";
import { useCopy } from "../i18n";
import Link from "next/link";
import { poolUrl } from "../routes";
import type { Context } from "../../registry";

export function JudgeBanner({ competitionId }: Context) {
  const t = useCopy();
  return (
    <Link className="btn alt self-start" href={poolUrl(competitionId)}>
      {t("Soi bài trước khi nộp", "Review your draft")} →
    </Link>
  );
}

export function JudgePanel() {
  const t = useCopy();
  return (
    <Link className="panel" href="/organizer/judge-desk">
      {t("Judge Desk")} →
    </Link>
  );
}
