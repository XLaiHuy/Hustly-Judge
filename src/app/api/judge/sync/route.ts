import { db } from "@/lib/db";
import { body, fail, handle } from "@/lib/session";
import { requireJudgeAccess } from "@/features/judge-engine/accessControl";
import { syncSubmissionToJudgeDesk } from "@/features/judge-engine/syncSubmission";
import { label } from "@/features/judge-engine/contracts";
export function POST(req: Request) {
  return handle(async () => {
    const b = await body(req);
    const id = b.submissionId ? label.parse(b.submissionId) : undefined;
    const row = id
      ? await db.judgeSubmission.findUnique({ where: { id } })
      : null;
    const { round } = await requireJudgeAccess(
      label.parse(row?.roundId ?? b.roundId),
      b.action === "sync" ? "grade" : "manage",
    );
    if (
      b.action === "reopen" &&
      row?.sourceSubmissionId &&
      row.revisionStatus === "locked"
    ) {
      const data = { revisionStatus: "latest", reopenedForResubmit: true };
      await db.$transaction([
        db.judgeSubmission.update({
          where: { id: row.id, revisionStatus: "locked" },
          data,
        }),
        db.submission.update({
          where: { id: row.sourceSubmissionId, revisionStatus: "locked" },
          data,
        }),
      ]);
      return { reopened: true };
    }
    if (b.action !== "sync" || !round.competitionRoundId)
      fail("Round mismatch", 400);
    const missing = await db.submission.findMany({
      where: {
        roundId: round.competitionRoundId,
        revisionStatus: { not: "superseded" },
        judgeSubmission: null,
      },
      select: { id: true },
    });
    for (const s of missing) await syncSubmissionToJudgeDesk(s.id);
    return { synced: missing.length };
  });
}
