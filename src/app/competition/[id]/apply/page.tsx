import { db, detail } from "@/lib/db";
import { current } from "@/lib/session";
import { notFound, redirect } from "next/navigation";
import type { Params } from "@/lib/forms";
import Apply from "@/ui/apply";
export default async function Page({ params }: Params) {
  const { id: competitionId } = await params;
  const c = await detail(competitionId);
  if (!c) notFound();
  const u = await current();
  if (!u)
    redirect(
      "/auth/login?callbackUrl=/competition/" + competitionId + "/apply",
    );
  if (u.role === "ORGANIZER")
    redirect("/organizer/competitions/" + competitionId);
  const team = await db.team.findFirst({
    where: { competitionId, members: { some: { userId: u.id } } },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, profile: true } } },
      },
      application: { select: { status: true } },
    },
  });
  if (
    (team && (team.userId !== u.id || team.application)) ||
    c.status !== "Open" ||
    (c.info as any).external
  )
    redirect("/competition/" + competitionId + "/pool");
  const matches = await db.match.findMany({
    where: { competitionId },
    include: { user: { select: { name: true } } },
  });
  return <Apply {...{ c, team, matches }} />;
}
