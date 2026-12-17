import { handle } from "@/lib/session";
import { streamReasoningSSE } from "@/lib/ai/nvidiaClient";
import { roundById, payload } from "@/features/judge-engine/server";
import { draft } from "@/features/judge-engine/contracts";
import { extractEvidence } from "@/features/judge-engine/evidenceEngine";
import { stressTestDraft } from "@/features/judge-engine/judgeOrchestrator";
export function POST(req: Request) {
  return handle(async () => {
    const { data, file } = await payload(req);
    const input = draft.parse({
      ...data,
      draftText: file?.size
        ? (await extractEvidence("", file)).rawText
        : (data.draftText ?? data.teamDraftText),
    });
    const round = await roundById(input.roundId);
    if (req.headers.get("accept")?.includes("text/event-stream"))
      throw streamReasoningSSE((emit) => stressTestDraft(round, input, emit));
    return stressTestDraft(round, input);
  });
}
