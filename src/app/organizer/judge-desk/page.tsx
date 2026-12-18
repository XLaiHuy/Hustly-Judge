import { judge } from "@/features/registry";
import { db } from "@/lib/db";
import { current } from "@/lib/session";
import { notFound, redirect } from "next/navigation";
import { requireJudgeAccess } from "@/features/judge-engine/accessControl";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ roundId?: string; competitionId?: string }>;
}) {
  const user = await current();
  if (!user) redirect("/auth/login?callbackUrl=/organizer/judge-desk");
  const where = { userId: user.id, role: { in: ["ADMIN", "JUDGE", "VIEWER"] } };
  const events = await db.competition.findMany({
    where: {
      OR: [{ ownerId: user.id }, { access: { some: where } }],
      status: { not: "DRAFT" },
    },
    orderBy: { id: "asc" },
    select: {
      id: true,
      title: true,
      type: true,
      ownerId: true,
      access: { where, select: { role: true } },
      rounds: {
        orderBy: { deadline: "asc" },
        select: { id: true, name: true, judgeRound: { select: { id: true } } },
      },
    },
  });
  const competitions = events.map((c) => ({
    id: c.id,
    title: c.title,
    type: c.type,
    role: c.ownerId === user.id ? "OWNER" : c.access[0].role,
    rounds: c.rounds.map((r) => ({
      id: r.id,
      name: r.name,
      judgeId: r.judgeRound?.id,
    })),
  }));
  const { roundId, competitionId } = await searchParams;
  const matches = (r: { id: string; judgeId?: string }) =>
    r.id === roundId || r.judgeId === roundId;
  const selected = competitions.find(
    (c) =>
      (!competitionId || c.id === competitionId) &&
      (!roundId || c.rounds.some(matches)),
  );
  if (!selected && (competitionId || roundId)) notFound();
  const r = roundId ? selected?.rounds.find(matches) : selected?.rounds[0];
  if (r?.judgeId) await requireJudgeAccess(r.judgeId, "view");
  return (
    <judge.Desk
      competitions={competitions}
      competitionId={selected?.id}
      roundId={r?.id}
    />
  );
}
