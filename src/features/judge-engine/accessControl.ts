import { db } from "@/lib/db";
import { current, fail } from "@/lib/session";
export type Level = "view" | "grade" | "manage";
export async function getCompetitionRole(
  competitionId: string,
  userId: string,
) {
  const competition = await db.competition.findUnique({
    where: { id: competitionId },
    select: {
      ownerId: true,
      access: { where: { userId }, select: { role: true } },
    },
  });
  if (competition?.ownerId === userId) return "OWNER";
  const role = competition?.access[0]?.role;
  return role === "ADMIN" || role === "JUDGE" || role === "VIEWER"
    ? role
    : null;
}
export async function requireCompetitionAccess(id: string | null, min: Level) {
  const user = (await current()) ?? fail("Please log in", 401);
  const role = id && (await getCompetitionRole(id, user.id));
  const manage = role === "OWNER" || role === "ADMIN";
  if (
    !role ||
    (!manage && (min === "manage" || (min === "grade" && role !== "JUDGE")))
  )
    fail();
  return { user, role, manage };
}
export async function requireJudgeAccess(roundId: string, min: Level) {
  const round =
    (await db.judgeRound.findUnique({ where: { id: roundId } })) ??
    fail("Round not found", 404);
  return {
    round,
    ...(await requireCompetitionAccess(round.competitionId, min)),
  };
}
export async function ownsEntry(
  entry: { ownerUserId: string | null; teamId: string | null },
  userId?: string,
) {
  if (!userId) return false;
  if (!entry.teamId) return entry.ownerUserId === userId;
  return !!(await db.teamMember.findFirst({
    where: { teamId: entry.teamId, userId },
  }));
}
