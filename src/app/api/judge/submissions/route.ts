import { z } from "zod";
import { db } from "@/lib/db";
import { handle } from "@/lib/session";
import { links, label } from "@/features/judge-engine/contracts";
import { params, payload } from "@/features/judge-engine/server";
import { requireJudgeAccess } from "@/features/judge-engine/accessControl";
import { analyzeSubmission } from "@/features/judge-engine/syncSubmission";
import { throttle } from "@/features/judge-engine/rateLimit";
import { GET as showcase } from "../showcase/route";
export function GET(req: Request) {
  if (params(req).has("showcase")) return showcase(req);
  return handle(async () => {
    const p = params(req);
    const { round } = await requireJudgeAccess(
      label.parse(p.get("roundId") ?? "hack-2026"),
      "view",
    );
    const search = p.get("search") || p.get("q") || "";
    const flag = p.get("flag");
    const rows = await db.judgeSubmission.findMany({
      where: { roundId: round.id, revisionStatus: { not: "superseded" } },
      orderBy: [{ triagePriority: "desc" }, { createdAt: "desc" }],
      omit: { embeddingJson: true },
      include: {
        chunks: {
          omit: { embeddingJson: true },
          orderBy: [{ pageNumber: "asc" }, { chunkIndex: "asc" }],
        },
        review: true,
        sourceSubmission: { select: { link: true } },
      },
    });
    const sorted = rows
      .map((s) => s.review?.totalScore ?? 0)
      .sort((a, b) => b - a);
    const cutoff = sorted[round.topN - 1];
    const submissions = rows
      .map((s) => {
        if (
          cutoff != null &&
          Math.abs((s.review?.totalScore ?? 0) - cutoff) <= 3 &&
          !s.triageReasons.includes("borderline_top_n")
        )
          s.triageReasons.push("borderline_top_n");
        return s;
      })
      .filter(
        (s) =>
          (!flag ||
            flag === "all" ||
            s.triageReasons.includes(flag) ||
            (flag === "missing" &&
              s.triageReasons.some((x) =>
                ["missing_evidence", "broken_demo"].includes(x),
              ))) &&
          (s.teamName + " " + s.title)
            .toLowerCase()
            .includes(search.toLowerCase()),
      );
    return { submissions };
  });
}
const schema = z.object({
  roundId: label.optional(),
  teamName: label,
  title: label,
  text: z.string().optional(),
  rawText: z.string().optional(),
  ...links,
});
export function POST(req: Request) {
  return handle(async () => {
    const { data, file } = await payload(req);

    const b = schema.parse(data);
    const { round, user } = await requireJudgeAccess(
      label.parse(b.roundId),
      "manage",
    );
    throttle("user:" + user.id, b.demoUrl ? "probe" : "extract");
    const analysis = await analyzeSubmission(round, {
      ...b,
      text: b.text ?? b.rawText ?? "",
      file,
    });
    const submission = await db.judgeSubmission.create({
      data: { ...analysis, sourceType: "external" },
      include: { review: true },
    });
    return {
      submission,
      mode: submission.review?.aiMode,
      provider: submission.review?.aiProvider,
      reason: submission.review?.aiModeReason,
    };
  });
}
