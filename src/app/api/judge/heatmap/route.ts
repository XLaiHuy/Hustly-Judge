import { announce } from "@/features/judge-engine/announcement";
import { requireJudgeAccess } from "@/features/judge-engine/accessControl";
import { db } from "@/lib/db";
import { body, handle, fail } from "@/lib/session";
import { clusters, params } from "@/features/judge-engine/server";
import { label } from "@/features/judge-engine/contracts";
export function GET(req: Request) {
  return handle(async () => {
    const { round } = await requireJudgeAccess(
      label.parse(params(req).get("roundId")),
      "view",
    );
    const stats = await clusters(round);
    return { locked: !stats.length, stats };
  });
}
export function POST(req: Request) {
  return handle(async () => {
    const input = await body(req);
    const { round } = await requireJudgeAccess(
      label.parse(input.roundId),
      "manage",
    );
    const competitionId = round.competitionId ?? fail();
    const marker = "judge-draft/" + round.id;
    if (input.publishId)
      return db.$transaction(async (tx) => {
        const a = await tx.announcement.findFirstOrThrow({
          where: {
            id: label.parse(input.publishId),
            round: marker,
            competitionId,
          },
        });
        return announce(
          tx,
          competitionId,
          { ...input, message: input.message || a.message },
          a.id,
        );
      });
    const stats = await clusters(round);
    if (!stats.length) fail("Cần tối thiểu 5 đội", 400);
    const message =
      stats
        .filter((s) => s.affectedCount)
        .slice(0, 5)
        .map((s) => s.issueSummary)
        .join(" ") || "Hãy rà soát bài theo barem trước khi nộp.";
    return db.announcement.create({
      data: { competitionId, round: marker, message, readers: [] },
    });
  });
}
