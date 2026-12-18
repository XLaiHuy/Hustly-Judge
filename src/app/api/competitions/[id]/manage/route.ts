import { announce } from "@/features/judge-engine/announcement";
import { db } from "@/lib/db";
import { mutation, fail } from "@/lib/session";
import { notify } from "@/lib/notify";
import type { Params } from "@/lib/forms";
import { z } from "zod";
export async function POST(req: Request, { params }: Params) {
  const competitionId = (await params).id;
  return mutation(req, (u, b) =>
    db.$transaction(async (tx) => {
      const c = await tx.competition.findUniqueOrThrow({
        where: { id: competitionId },
        include: { access: true, rounds: true },
      });
      const admin =
        c.ownerId === u.id ||
        c.access.some((x) => x.userId === u.id && x.role === "ADMIN");
      if (!admin || ["judge", "advance"].includes(b.action)) fail();
      const href = "/competition/" + competitionId + "/pool";
      if (b.action === "share") {
        if (u.id !== c.ownerId) fail();
        const member = await tx.user.findUnique({
          where: { email: z.email().parse(b.email).toLowerCase() },
        });
        if (!member || member.id === u.id)
          fail("Enter another registered account's email", 400);
        const userId = member.id,
          role = z.enum(["ADMIN", "JUDGE", "VIEWER"]).parse(b.role);
        await tx.competitionMemberAccess.upsert({
          where: { competitionId_userId: { competitionId, userId } },
          create: { competitionId, userId, role },
          update: { role },
        });
        return notify(
          tx,
          [userId],
          role + " · " + c.title,
          "/organizer/competitions/" + competitionId,
        );
      }
      if (b.action === "announce") return announce(tx, competitionId, b);
      const team = await tx.team.findFirst({
        where: { id: z.string().parse(b.teamId), competitionId },
        include: { members: true, application: true },
      });
      if (!team?.application) fail("Application not found", 404);
      const ids = team.members.map((m) => m.userId);
      if (!["review", "award"].includes(b.action)) fail("Unknown action", 400);
      const award = b.action === "award";
      const value = award
        ? z
            .enum(["1st Prize", "2nd Prize", "Finalist", "Participant"])
            .parse(b.value)
        : z.enum(["Approved", "Rejected"]).parse(b.value);
      await tx.application.update({
        where: { teamId: team.id },
        data: award ? { award: value } : { status: value },
      });
      return notify(
        tx,
        ids,
        c.title + " · " + value,
        award ? "/your-activities" : href,
      );
    }),
  );
}
