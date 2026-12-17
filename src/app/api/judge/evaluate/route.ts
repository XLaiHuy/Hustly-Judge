import { z } from "zod";
import { db } from "@/lib/db";
import { body, handle, fail } from "@/lib/session";
import { managed } from "@/features/judge-engine/server";
import { score, rubric, total, label } from "@/features/judge-engine/contracts";
export function PATCH(req: Request) {
  return handle(async () => {
    const { submissionId, scores, feedback, decision, optInShowcase } = z
      .object({
        submissionId: label,
        scores: z.array(score),
        feedback: z.string().max(6000),
        optInShowcase: z.boolean(),
        decision: z.enum(["pending", "selected_top_n", "not_selected"]),
      })
      .parse(await body(req));
    const row =
      (await db.judgeSubmission.findUnique({ where: { id: submissionId } })) ??
      fail("Không có bài", 404);
    const round = await managed(row.roundId);
    const criteria = rubric.parse(round.rubricJson);
    if (criteria.length !== scores.length) fail("Kiểm tra lại barem", 400);
    return db.$transaction(
      async (tx) => {
        if (
          decision === "selected_top_n" &&
          (await tx.judgeReview.count({
            where: {
              submission: { roundId: round.id },
              submissionId: { not: submissionId },
              decision,
            },
          })) >= round.topN
        )
          fail("Đã đủ Top " + round.topN, 409);
        return tx.judgeReview.update({
          where: { submissionId },
          data: {
            humanScoresJson: Object.fromEntries(
              criteria.map((c, i) => [c.name, scores[i]]),
            ),
            humanFeedback: feedback,
            totalScore: total(criteria, scores),
            decision,
            optInShowcase,
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
  });
}
