import { db, detail } from "@/lib/db";
import { current } from "@/lib/session";
import { notFound } from "next/navigation";
import type { Params } from "@/lib/forms";
import Pool from "@/ui/pool";
export default async function Page({ params }: Params) {
  const { id: competitionId } = await params;
  const c = await detail(competitionId);
  if (!c) notFound();
  const u = await current();
  const teams = await db.team.findMany({
    where: { competitionId },
    omit: { answers: true },
    include: {
      members: { include: { user: { select: { name: true } } } },
      application: { select: { status: true, award: true } },
      requests: { where: { status: "Pending" } },
    },
  });
  const mine = teams.find((t) => t.members.some((m) => m.userId === u?.id));
  const submissions = mine
    ? await db.submission.findMany({
        where: { teamId: mine.id },
        include: {
          judgeSubmission: {
            select: {
              id: true,
              teamConsentStatus: true,
              review: {
                select: { showcaseSummaryJson: true, showcaseBadge: true },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      })
    : [];
  const topics = await db.discussionTopic.findMany({
    where: { competitionId },
    include: { replies: { orderBy: { createdAt: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
  const news = await db.announcement.findMany({
    omit: { recipientIds: true },
    where: {
      competitionId,
      recipientIds: { has: u?.id ?? "" },
      NOT: { round: { startsWith: "judge-draft/" } },
    },
    orderBy: { createdAt: "desc" },
  });
  const matches = await db.match.findMany({
    where: { competitionId },
    include: { user: { select: { name: true } } },
  });
  return (
    <Pool
      {...{
        c,
        submissions,
        topics,
        news: news.map((n) => ({
          ...n,
          readers: u && n.readers.includes(u.id) ? [u.id] : [],
        })),
        matches,
      }}
      teams={teams.map((t) => ({
        ...t,
        application: t.members.some((m) => m.userId === u?.id)
          ? t.application
          : t.application
            ? { status: "Registered" }
            : null,
        requests: t.requests.filter(
          (r) => t.userId === u?.id || r.userId === u?.id,
        ),
      }))}
    />
  );
}
