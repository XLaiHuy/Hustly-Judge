import { db } from "@/lib/db";
import { body, handle, fail } from "@/lib/session";
import { managed, clusters, params } from "@/features/judge-engine/server";
import { label } from "@/features/judge-engine/contracts";
export function GET(req: Request) {
  return handle(async () => {
    const round = await managed(params(req).get("roundId") || undefined);
    const stats = await clusters(round);
    return { locked: !stats.length, stats };
  });
}
export function POST(req: Request) {
  return handle(async () => {
    const input = await body(req);
    const round = await managed(label.parse(input.roundId));
    const competitionId = round.competitionId ?? fail();
    const marker = "judge-draft/" + round.id;
    if (input.publishId)
      return db.announcement.update({
        where: {
          id: label.parse(input.publishId),
          round: marker,
          competitionId,
        },
        data: { round: round.name },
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
