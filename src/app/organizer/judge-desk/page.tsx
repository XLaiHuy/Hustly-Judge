import { judge } from "@/features/registry";
import { db } from "@/lib/db";
import { current } from "@/lib/session";
import { notFound, redirect } from "next/navigation";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ roundId?: string; competitionId?: string }>;
}) {
  const user = await current();
  if (!user) redirect("/auth/login?callbackUrl=/organizer/judge-desk");
  const events = await db.competition.findMany({
    where: { ownerId: user.id, status: { not: "DRAFT" } },
    select: { id: true, title: true },
  });
  const rounds = await db.judgeRound.findMany({
    where: { competitionId: { in: events.map((x) => x.id) } },
    orderBy: { createdAt: "desc" },
    select: { id: true, competitionId: true },
  });
  const competitions = events.map((c) => ({
    ...c,
    roundId: rounds.find((r) => r.competitionId === c.id)?.id,
  }));
  const { roundId, competitionId } = await searchParams;
  const selected = competitionId
    ? competitions.find((c) => c.id === competitionId)
    : undefined;
  if (competitionId && !selected) notFound();
  const round = roundId
    ? rounds.find(
        (r) =>
          r.id === roundId && (!selected || selected.id === r.competitionId),
      )
    : selected
      ? rounds.find((r) => r.id === selected.roundId)
      : (rounds.find((r) => r.id === "hack-2026") ?? rounds[0]);
  if (roundId && !round) notFound();
  return (
    <judge.Desk
      roundId={round?.id}
      competitions={selected ? [selected] : competitions}
    />
  );
}
