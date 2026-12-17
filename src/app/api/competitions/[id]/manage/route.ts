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
      if (
        !admin &&
        !(
          b.action === "judge" &&
          c.access.some((x) => x.userId === u.id && x.role === "JUDGE")
        )
      )
        fail();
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
      if (b.action === "announce") {
        const round = z
            .enum(["All", ...c.rounds.map((x) => x.name)])
            .parse(b.round || "All"),
          message = z.string().trim().min(1).max(3000).parse(b.message);
        await tx.announcement.create({
          data: { competitionId, round, message, readers: [] },
        });
        const members = await tx.teamMember.findMany({
          where: { competitionId },
        });
        return notify(
          tx,
          members.map((m) => m.userId),
          c.title + " · " + message,
          href + "#2",
        );
      }
      const team = await tx.team.findFirst({
        where: { id: z.string().parse(b.teamId), competitionId },
        include: { members: true, application: true },
      });
      if (!team?.application) fail("Application not found", 404);
      const ids = team.members.map((m) => m.userId);
      if (b.action === "judge" || b.action === "advance") {
        const advancing = b.action === "advance";
        const data = advancing
          ? { advancing: true }
          : {
              score: z.coerce.number().int().min(0).max(100).parse(b.score),
              feedback: z
                .string()
                .max(3000)
                .parse(b.feedback || ""),
            };
        await tx.submission.update({
          where: { id: z.string().parse(b.id), teamId: team.id },
          data,
        });
        return notify(
          tx,
          ids,
          c.title + (advancing ? " · Advancing" : " · Score " + data.score),
          href + "#1",
        );
      }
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
