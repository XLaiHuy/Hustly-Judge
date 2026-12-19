import { current, fail, handle } from "@/lib/session";
import { db } from "@/lib/db";
import { streamReasoningSSE, type Emit } from "@/lib/ai/nvidiaClient";
import { roundById, payload, params } from "@/features/judge-engine/server";
import { throttle } from "@/features/judge-engine/rateLimit";
import { draft } from "@/features/judge-engine/contracts";
import {
  stressTestDraft,
  parseStressRunHistory,
} from "@/features/judge-engine/judgeOrchestrator";

export function GET(req: Request) {
  return handle(async () => {
    const user = (await current()) ?? fail("Please log in", 401);
    const roundId = params(req).get("roundId")?.trim();
    if (!roundId) fail("Missing roundId", 400);
    const round = await roundById(roundId);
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
    const ownerFilters = [
      { userId: user.id },
      ...(member?.teamId ? [{ teamId: member.teamId }] : []),
    ];
    const rows = await db.stressTestRun.findMany({
      where: {
        roundId: round.id,
        OR: ownerFilters,
      },
      orderBy: { createdAt: "desc" },
      take: 15,
    });
    return {
      runs: rows.map((row) => {
        const history = parseStressRunHistory(row.historyJson);
        return {
          id: row.id,
          createdAt: row.createdAt.toISOString(),
          teamDraftText: row.teamDraftText,
          demoUrl: row.demoUrl ?? "",
          repoUrl: row.repoUrl ?? "",
          slideOrDriveUrl: row.slideOrDriveUrl ?? "",
          report: {
            ...(row.verdictJson as Record<string, unknown>),
            runId: row.id,
          },
          chat: history.chat,
          defenseReplies: history.defenseReplies,
        };
      }),
    };
  });
}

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
      stressTestDraft(
        round,
        input,
        emit,
        true,
        images,
        member?.teamId,
        file,
        user.id,
      );
    if (req.headers.get("accept")?.includes("text/event-stream"))
      throw streamReasoningSSE(run);
    return run();
  });
}
