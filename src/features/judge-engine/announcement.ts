import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { notify } from "@/lib/notify";
import { fail } from "@/lib/session";
export async function announce(
  tx: Prisma.TransactionClient,
  competitionId: string,
  b: Record<string, unknown>,
  draftId?: string,
) {
  const scope = z
    .enum([
      "all_teams",
      "approved_teams",
      "advancing_teams",
      "round_submitters",
    ])
    .default("all_teams")
    .parse(b.audienceScope);
  const message = z.string().trim().min(1).max(3000).parse(b.message);
  const competition = await tx.competition.findUniqueOrThrow({
    where: { id: competitionId },
    include: { rounds: true },
  });
  const target =
    scope === "round_submitters"
      ? competition.rounds.find((r) => r.id === b.targetRoundId)
      : null;
  if (scope === "round_submitters" && !target) fail("Round required", 400);
  const team =
    scope === "approved_teams"
      ? { application: { status: "Approved" } }
      : scope === "advancing_teams" || target
        ? {
            submissions: {
              some: {
                revisionStatus: { not: "superseded" },
                ...(target ? { roundId: target.id } : { advancing: true }),
              },
            },
          }
        : {};
  const members = await tx.teamMember.findMany({
    where: { competitionId, team },
    select: { userId: true },
  });
  const recipientIds = members.map((m) => m.userId),
    email = !!process.env.MAIL_WEBHOOK_URL;
  const data = {
    competitionId,
    round: target?.name ?? "All",
    message,
    readers: [],
    audienceScope: scope,
    targetRoundId: target?.id,
    recipientIds,
    recipientCount: recipientIds.length,
    emailStatus: email ? "queued" : "in_app_only",
  };
  const a = draftId
    ? await tx.announcement.update({
        where: {
          id: draftId,
          competitionId,
          round: { startsWith: "judge-draft/" },
        },
        data,
      })
    : await tx.announcement.create({ data });
  await notify(
    tx,
    recipientIds,
    competition.title + " · " + message,
    "/competition/" + competitionId + "/pool#2",
    "Competition",
    email,
  );
  return a;
}
