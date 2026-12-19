import { z } from "zod";
import { db } from "@/lib/db";
import { body, handle, fail } from "@/lib/session";
import { requireJudgeAccess } from "@/features/judge-engine/accessControl";
import { syncReviewToSubmission } from "@/features/judge-engine/syncSubmission";
import {
  advancingBadges,
  score,
  rubric,
  total,
  label,
} from "@/features/judge-engine/contracts";
export function PATCH(req: Request) {
  return handle(async () => {
    const { submissionId, scores, feedback, decision, optInShowcase } = z
      .object({
        submissionId: label,
        scores: z.array(score),
        feedback: z.string().max(6000),
        optInShowcase: z.boolean().optional(),
        decision: z.enum(["pending", "selected_top_n", "not_selected"]),
      })
      .parse(await body(req));
    const row =
      (await db.judgeSubmission.findUnique({ where: { id: submissionId } })) ??
      fail("Không có bài", 404);
    const { round, user, manage } = await requireJudgeAccess(
      row.roundId,
      "grade",
    );
    if (row.revisionStatus === "superseded") fail("Superseded", 409);
    if (!manage && (decision !== "pending" || optInShowcase)) fail();
    if (optInShowcase) fail("Use the nomination workflow", 400);
    const criteria = rubric.parse(round.rubricJson);
    if (criteria.length !== scores.length) fail("Kiểm tra lại barem", 400);
    const isDemoCompetition = round.competitionId?.startsWith("demo-") ?? false;
    if (
      decision === "selected_top_n" &&
      !isDemoCompetition &&
      (row.sourceType === "public_demo" || row.sourceType === "synthetic")
    )
      fail(
        "Bài mẫu minh họa không chiếm suất Top " +
          round.topN +
          " của đội thi thật",
        409,
      );
    return db.$transaction(
      async (tx) => {
        if (
          decision === "selected_top_n" &&
          (await tx.judgeReview.count({
            where: {
              submission: {
                roundId: round.id,
                revisionStatus: { not: "superseded" },
              },
              submissionId: { not: submissionId },
              decision,
            },
          })) >= round.topN
        )
          fail("Đã đủ Top " + round.topN, 409);
        const clearBadge =
          manage &&
          decision !== "selected_top_n" &&
          advancingBadges.has(
            (
              await tx.judgeReview.findUniqueOrThrow({
                where: { submissionId },
                select: { showcaseBadge: true },
              })
            ).showcaseBadge,
          );
        const review = await tx.judgeReview.update({
          where: { submissionId },
          data: {
            humanScoresJson: Object.fromEntries(
              criteria.map((c, i) => [c.name, scores[i]]),
            ),
            humanFeedback: feedback,
            totalScore: total(criteria, scores),
            decision: manage ? decision : undefined,
            ...(clearBadge
              ? { showcaseBadge: "none", optInShowcase: false }
              : {}),
            gradedByName: user.name,
            gradedByUserId: user.id,
          },
        });
        if (clearBadge)
          await tx.judgeSubmission.updateMany({
            where: { id: submissionId, teamConsentStatus: "pending_team" },
            data: { teamConsentStatus: "none" },
          });
        await syncReviewToSubmission(submissionId, tx);
        return review;
      },
      { isolationLevel: "Serializable" },
    );
  });
}
