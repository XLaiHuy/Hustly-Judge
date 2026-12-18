import { z } from "zod";
import { db } from "@/lib/db";
import { body, handle, fail } from "@/lib/session";
import { requireJudgeAccess } from "@/features/judge-engine/accessControl";
import { throttle } from "@/features/judge-engine/rateLimit";
import { flagsFor, label } from "@/features/judge-engine/contracts";
import { webProbe } from "@/features/judge-engine/webProbe";
export function POST(req: Request) {
  return handle(async () => {
    const input = z
      .object({
        submissionId: label.optional(),
        url: z.string().max(2048).optional(),
      })
      .parse(await body(req));
    if (!input.submissionId) fail("Submission required", 400);
    const row =
      (await db.judgeSubmission.findUnique({
        where: { id: input.submissionId },
      })) ?? fail("Không có bài", 404);
    const { user } = await requireJudgeAccess(row.roundId, "grade");
    throttle("user:" + user.id, "probe");
    const probe = await webProbe(row.demoUrl || fail("Không có demo", 400));
    const flags = row.triageReasons.filter((x) => x !== "broken_demo");
    if (probe.isBrokenOrStatic) flags.push("broken_demo");
    await db.judgeSubmission.update({
      where: { id: row.id },
      data: {
        webProbeJson: JSON.parse(JSON.stringify(probe)),
        ...flagsFor(flags),
      },
    });
    return probe;
  });
}
