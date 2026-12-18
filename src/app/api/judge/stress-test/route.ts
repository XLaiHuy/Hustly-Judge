import { current, fail, handle } from "@/lib/session";
import { db } from "@/lib/db";
import { streamReasoningSSE, type Emit } from "@/lib/ai/nvidiaClient";
import { roundById, payload } from "@/features/judge-engine/server";
import { throttle } from "@/features/judge-engine/rateLimit";
import { draft } from "@/features/judge-engine/contracts";
import { stressTestDraft } from "@/features/judge-engine/judgeOrchestrator";
export function POST(req: Request) {
  return handle(async () => {
    const user = (await current()) ?? fail("Please log in", 401);
    const { data, file, images } = await payload(req);
    const input = draft.parse({
      ...data,
      draftText:
        data.draftText ||
        data.teamDraftText ||
        data.demoUrl ||
        data.repoUrl ||
        data.slideOrDriveUrl ||
        (file || images?.length ? "[attachment]" : ""),
    });
    const round = await roundById(input.roundId);
    if (input.repoUrl && !round.allowedInputs.includes("github_repo"))
      fail("GitHub is only available for Hackathon", 400);
    throttle("user:" + user.id, input.demoUrl ? "probe" : "extract");
    const member = round.competitionId
      ? await db.teamMember.findUnique({
          where: {
            competitionId_userId: {
              competitionId: round.competitionId,
              userId: user.id,
            },
          },
        })
      : null;
    const run = (emit?: Emit) =>
      stressTestDraft(round, input, emit, true, images, member?.teamId, file);
    if (req.headers.get("accept")?.includes("text/event-stream"))
      throw streamReasoningSSE(run);
    return run();
  });
}
